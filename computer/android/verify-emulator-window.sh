#!/usr/bin/env bash
set -eu
for attempt in 1 2 3 4 5 6; do
  rm -f /tmp/synthia-window.xml
  adb shell rm -f /sdcard/synthia-window.xml
  if timeout 45 adb shell uiautomator dump /sdcard/synthia-window.xml && adb pull /sdcard/synthia-window.xml /tmp/synthia-window.xml && grep -q "<node " /tmp/synthia-window.xml && grep -q 'package="org.synthai.computer"' /tmp/synthia-window.xml; then
    exit 0
  fi
  adb logcat -d > /tmp/synthia-startup.log
  adb shell dumpsys activity activities > /tmp/synthia-activities.log
  sleep 15
done
exit 1
