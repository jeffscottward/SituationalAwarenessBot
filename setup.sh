#!/bin/bash

# Setup Situational Awareness Holdings Monitor

echo "Setting up Situational Awareness Holdings Monitor..."

# Copy plist to LaunchAgents directory
cp com.situational.awareness.monitor.plist ~/Library/LaunchAgents/

# Load the launch agent
launchctl load ~/Library/LaunchAgents/com.situational.awareness.monitor.plist

echo "✅ Launch agent installed and loaded"
echo "📊 Holdings will be monitored every hour"
echo "📝 Logs will be written to holdings.log"
echo ""
echo "Commands:"
echo "  Start:   launchctl load ~/Library/LaunchAgents/com.situational.awareness.monitor.plist"
echo "  Stop:    launchctl unload ~/Library/LaunchAgents/com.situational.awareness.monitor.plist"
echo "  Manual:  bun run holdings-monitor.ts"
echo "  Logs:    tail -f holdings.log"
