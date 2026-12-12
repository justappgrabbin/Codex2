package org.synthai.computer;

import android.content.Context;
import android.system.Os;
import android.util.Log;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Android side of the hidden Linux backend.
 *
 * Adapted from Alexis's Stellar-proximology LocalLinuxRuntime.java
 * (donor: computer/donors/copied/android-runtime/LocalLinuxRuntime.java).
 * It does not invent a runtime: it extracts the same rootfs tar and points the
 * Node host at the same libproot.so + workspace argv.
 *
 * If those assets are not staged, the Node side falls back to Android's own
 * /system/bin/sh, so the terminal still runs real commands.
 */
public final class LinuxBridge {
    private static final String TAG = "SynthiaLinux";
    private final Context context;
    private final File runtimeDir;
    private final File rootfsDir;
    private final File workspaceDir;
    private final File readyMarker;

    public LinuxBridge(Context context, File workspaceDir) {
        this.context = context.getApplicationContext();
        this.runtimeDir = new File(context.getFilesDir(), "synthia-linux");
        this.rootfsDir = new File(runtimeDir, "rootfs-" + primaryAbi() + "-" + packageUpdateTime(context));
        this.workspaceDir = workspaceDir;
        this.readyMarker = new File(rootfsDir, ".synthia-ready");
    }

    private static long packageUpdateTime(Context context) {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).lastUpdateTime;
        } catch (android.content.pm.PackageManager.NameNotFoundException error) {
            throw new IllegalStateException("Cannot identify installed runtime version", error);
        }
    }

    /** Extract the rootfs if it is present, then publish the backend to Node. */
    public synchronized void prepareAndConfigure() {
        boolean prepared = false;
        try {
            prepared = ensurePrepared();
        } catch (Exception error) {
            Log.w(TAG, "Embedded Linux rootfs was not prepared; falling back to Android shell", error);
        }
        configureEnvironment(prepared);
    }

    public synchronized boolean ensurePrepared() throws Exception {
        if (readyMarker.isFile() && prootBinary() != null && new File(rootfsDir, "bin/sh").canExecute()) {
            String marker = new String(java.nio.file.Files.readAllBytes(readyMarker.toPath()), StandardCharsets.UTF_8);
            if (marker.equals("abi=" + primaryAbi())) return probeRuntime(prootBinary());
        }
        if (readyMarker.exists() && !readyMarker.delete()) throw new IOException("Cannot invalidate Linux readiness marker");
        File proot = prootBinary();
        if (proot == null) return false;

        if (!runtimeDir.exists() && !runtimeDir.mkdirs()) throw new IOException("Could not create runtime directory");
        if (!workspaceDir.exists() && !workspaceDir.mkdirs()) throw new IOException("Could not create workspace directory");
        if (!rootfsDir.exists() && !rootfsDir.mkdirs()) throw new IOException("Could not create rootfs directory");

        String abi = primaryAbi();
        if (!abi.equals("arm64-v8a") && !abi.equals("armeabi-v7a")) {
            Log.i(TAG, "No embedded Linux rootfs for ABI: " + abi);
            return false;
        }
        String asset = isArm64() ? "web/runtime/rootfs-arm64.tar" : "web/runtime/rootfs-arm.tar";
        try (InputStream raw = new BufferedInputStream(context.getAssets().open(asset))) {
            Log.i(TAG, "Extracting Linux asset: " + asset);
            extractTar(raw, rootfsDir);
            if (!new File(rootfsDir, "bin/sh").canExecute()) throw new IOException("Extracted rootfs missing executable bin/sh");
            Log.i(TAG, "Linux rootfs extraction completed");
        }
        if (!probeRuntime(proot)) return false;
        try (FileOutputStream out = new FileOutputStream(readyMarker)) {
            out.write(("abi=" + primaryAbi()).getBytes(StandardCharsets.UTF_8));
        }
        return true;
    }

    // Execute the guest shell before advertising the embedded backend.
    private boolean probeRuntime(File proot) throws Exception {
        if (proot == null || !workspaceDir.isDirectory()) return false;
        File output = File.createTempFile("linux-probe-", ".log", context.getCacheDir());
        Process child = null;
        try {
            ProcessBuilder builder = new ProcessBuilder(proot.getAbsolutePath(),
                "-0", "-r", rootfsDir.getAbsolutePath(),
                "-b", workspaceDir.getAbsolutePath() + ":/workspace",
                "-b", context.getCacheDir().getAbsolutePath() + ":/tmp",
                "-b", "/dev", "-w", "/workspace", "/bin/sh", "-lc",
                "printf SYNTHIA_GUEST_READY");
            builder.directory(workspaceDir);
            builder.environment().put("PROOT_NO_SECCOMP", "1");
            builder.environment().put("PROOT_TMP_DIR", context.getCacheDir().getAbsolutePath());
            builder.environment().put("TMPDIR", context.getCacheDir().getAbsolutePath());
            builder.redirectErrorStream(true).redirectOutput(output);
            child = builder.start();
            if (!child.waitFor(8, java.util.concurrent.TimeUnit.SECONDS)) {
                Log.w(TAG, "Embedded Linux execution probe timed out");
                return false;
            }
            boolean ready = child.exitValue() == 0 && output.length() <= 65536 &&
                new String(java.nio.file.Files.readAllBytes(output.toPath()), StandardCharsets.UTF_8)
                    .contains("SYNTHIA_GUEST_READY");
            Log.i(TAG, "Embedded Linux execution probe: " + ready);
            return ready;
        } finally {
            if (child != null && child.isAlive()) child.destroyForcibly();
            if (!output.delete()) Log.w(TAG, "Could not remove temporary probe output");
        }
    }

    private void configureEnvironment(boolean prepared) {
        try {
            Os.setenv("LINUX_CONTAINER_ENABLED", "true", true);
            Os.setenv("LINUX_CONTAINER_SHELL", "/system/bin/sh", true);
            Os.unsetenv("SYNTHIA_PROOT");
            Os.unsetenv("SYNTHIA_LINUX_ROOTFS");
            Os.unsetenv("SYNTHIA_LINUX_WORKSPACE");
            Os.unsetenv("SYNTHIA_LINUX_TMP");
            if (prepared) {
                File proot = prootBinary();
                if (proot != null) {
                    Os.setenv("SYNTHIA_PROOT", proot.getAbsolutePath(), true);
                    Os.setenv("SYNTHIA_LINUX_ROOTFS", rootfsDir.getAbsolutePath(), true);
                    Os.setenv("SYNTHIA_LINUX_WORKSPACE", workspaceDir.getAbsolutePath(), true);
                    Os.setenv("SYNTHIA_LINUX_TMP", context.getCacheDir().getAbsolutePath(), true);
                }
            }
        } catch (Exception error) {
            Log.w(TAG, "Could not publish Linux backend environment", error);
        }
    }

    private File prootBinary() {
        File proot = new File(context.getApplicationInfo().nativeLibraryDir, "libproot.so");
        return proot.isFile() && proot.canExecute() ? proot : null;
    }

    private boolean isArm64() {
        return primaryAbi().contains("arm64");
    }

    private String primaryAbi() {
        if (android.os.Build.SUPPORTED_ABIS != null && android.os.Build.SUPPORTED_ABIS.length > 0) {
            return android.os.Build.SUPPORTED_ABIS[0];
        }
        return android.os.Build.CPU_ABI == null ? "unknown" : android.os.Build.CPU_ABI;
    }

    // --- tar extraction copied from LocalLinuxRuntime.java ---

    private void extractTar(InputStream input, File destination) throws Exception {
        byte[] header = new byte[512];
        while (true) {
            int read = readFully(input, header);
            if (read == 0) throw new IOException("Tar ended before end marker");
            if (read != 512) throw new IOException("Truncated tar header");
            if (isZeroBlock(header)) {
                if (readFully(input, header) != 512 || !isZeroBlock(header)) {
                    throw new IOException("Missing second tar end block");
                }
                break;
            }
            validateChecksum(header);

            String name = readString(header, 0, 100);
            String prefix = readString(header, 345, 155);
            if (!prefix.isEmpty()) name = prefix + "/" + name;
            long size = parseOctal(header, 124, 12);
            int mode = (int) parseOctal(header, 100, 8);
            byte type = header[156];
            String linkName = readString(header, 157, 100);

            String clean = name.replace('\\', '/');
            while (clean.startsWith("./")) clean = clean.substring(2);
            if (clean.isEmpty() || clean.startsWith("/") || clean.contains("../")) {
                skipFully(input, size);
                skipPadding(input, size);
                continue;
            }

            File out = new File(destination, clean);
            String root = destination.getCanonicalPath();
            String child = out.getCanonicalPath();
            if (!child.equals(root) && !child.startsWith(root + File.separator)) {
                throw new IOException("Tar path escaped rootfs: " + clean);
            }

            if (type == '5') {
                if (!out.exists() && !out.mkdirs()) throw new IOException("mkdir failed: " + clean);
                applyMode(out, mode);
            } else if (type == '2') {
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                try {
                    if (out.exists()) out.delete();
                    Os.symlink(linkName, out.getAbsolutePath());
                } catch (Exception error) {
                    Log.w(TAG, "symlink skipped: " + clean, error);
                }
            } else if (type == '1') {
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                File target = new File(destination, linkName);
                try {
                    if (out.exists()) out.delete();
                    Os.link(target.getAbsolutePath(), out.getAbsolutePath());
                } catch (Exception error) {
                    Log.w(TAG, "hardlink skipped: " + clean, error);
                }
            } else if (type == 0 || type == '0') {
                File parent = out.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                try (FileOutputStream output = new FileOutputStream(out)) {
                    copyExact(input, output, size);
                }
                applyMode(out, mode);
                skipPadding(input, size);
                continue;
            } else {
                skipFully(input, size);
            }
            skipPadding(input, size);
        }
    }

    // Reject damaged headers before trusting their size or path fields.
    private static void validateChecksum(byte[] header) throws IOException {
        long expected = parseOctal(header, 148, 8);
        long actual = 0;
        for (int i = 0; i < header.length; i++) {
            actual += (i >= 148 && i < 156) ? 32 : (header[i] & 0xff);
        }
        if (expected != actual) throw new IOException("Invalid tar header checksum");
    }

    private static void applyMode(File file, int mode) throws IOException {
        try { Os.chmod(file.getAbsolutePath(), mode & 0777); }
        catch (Exception error) { throw new IOException("Cannot apply tar permissions: " + file.getName(), error); }
    }

    private static int readFully(InputStream in, byte[] buffer) throws IOException {
        int off = 0;
        while (off < buffer.length) {
            int n = in.read(buffer, off, buffer.length - off);
            if (n < 0) break;
            off += n;
        }
        return off;
    }

    private static void copyExact(InputStream in, FileOutputStream out, long size) throws IOException {
        byte[] buffer = new byte[8192];
        long left = size;
        while (left > 0) {
            int n = in.read(buffer, 0, (int) Math.min(buffer.length, left));
            if (n < 0) throw new IOException("Unexpected EOF in tar");
            out.write(buffer, 0, n);
            left -= n;
        }
    }

    private static void skipFully(InputStream in, long size) throws IOException {
        long left = size;
        while (left > 0) {
            long n = in.skip(left);
            if (n <= 0) {
                if (in.read() < 0) throw new IOException("Unexpected EOF while skipping tar");
                n = 1;
            }
            left -= n;
        }
    }

    private static void skipPadding(InputStream in, long size) throws IOException {
        long pad = (512 - (size % 512)) % 512;
        skipFully(in, pad);
    }

    private static boolean isZeroBlock(byte[] block) {
        for (byte b : block) if (b != 0) return false;
        return true;
    }

    private static String readString(byte[] data, int offset, int length) {
        int end = offset;
        int max = offset + length;
        while (end < max && data[end] != 0) end++;
        return new String(data, offset, end - offset, StandardCharsets.UTF_8).trim();
    }

    private static long parseOctal(byte[] data, int offset, int length) throws IOException {
        String value = readString(data, offset, length).replace("\u0000", "").trim();
        if (value.isEmpty()) return 0;
        try {
            if (!value.matches("[0-7]+")) throw new NumberFormatException("Non-octal digits");
            return Long.parseLong(value, 8);
        }
        catch (NumberFormatException error) { throw new IOException("Invalid tar numeric field", error); }
    }
}
