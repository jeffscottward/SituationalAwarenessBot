# Situational Awareness Holdings Monitor

Automated monitoring system for Situational Awareness LP's live holdings data from WhaleWisdom.

## Features

- **Live Data Extraction** - Pulls real-time holdings from WhaleWisdom website
- **Change Detection** - Compares with previous runs and highlights differences
- **Desktop Notifications** - macOS notifications when changes are detected
- **Options Detection** - Identifies PUT/CALL positions vs stock holdings
- **Automatic Monitoring** - Runs every hour via macOS Launch Agent
- **Clean Output** - Formatted table with rankings and percentages

## Quick Start

1. **Install Dependencies**
   ```bash
   bun install
   ```

2. **Setup Automatic Monitoring**
   ```bash
   ./setup.sh
   ```

3. **Manual Run**
   ```bash
   bun run holdings-monitor.ts
   ```

## Sample Output

### First Run (New Holdings)
```
======================================================================
SITUATIONAL AWARENESS LP - LIVE HOLDINGS
2025-10-24T14:30:10.233Z
======================================================================

🔄 CHANGES DETECTED:
🆕 NEW: SMH PUT at 22.75% (rank 1)
🆕 NEW: CORZ STOCK at 20.71% (rank 2)
🆕 NEW: INTC CALL at 18.09% (rank 3)

Rank | Symbol | Type     | Portfolio %
----------------------------------------
 1   | SMH    | PUT      |  22.75%
 2   | CORZ   | STOCK    |  20.71%
 3   | INTC   | CALL     |  18.09%
 4   | AVGO   | STOCK    |  13.11%
 5   | VST    | STOCK    |   9.86%
 6   | EQT    | STOCK    |   4.99%
 7   | CEG    | STOCK    |   4.11%
 8   | IREN   | STOCK    |   3.72%
 9   | APLD   | STOCK    |   2.65%

Total holdings: 9

Options Positions:
  SMH PUT: 22.75%
  INTC CALL: 18.09%
```

### Subsequent Run (No Changes)
```
======================================================================
SITUATIONAL AWARENESS LP - LIVE HOLDINGS
2025-10-24T14:33:26.171Z
======================================================================

✅ No changes since last run
```

### When Changes Occur
```
🔄 CHANGES DETECTED:
📈 CORZ: 20.71% → 22.15% (+1.44%)
⬆️ CORZ: rank 2 → 1
📉 SMH: 22.75% → 20.50% (-2.25%)
⬇️ SMH: rank 1 → 2
❌ REMOVED: APLD STOCK (was 2.65%)
🆕 NEW: TSLA STOCK at 3.20% (rank 9)
```

## Desktop Notifications

The system sends macOS desktop notifications for:
- **Changes detected** - Shows change count and top holding
- **First run** - Confirms monitoring has started
- **Errors** - Alerts if something goes wrong
- **No notifications** - When no changes occur (silent monitoring)

## Change Detection Icons

| Icon | Meaning |
|------|---------|
| 🆕 | New holding added |
| ❌ | Holding removed |
| 📈 | Percentage increased |
| 📉 | Percentage decreased |
| ⬆️ | Rank improved (moved up) |
| ⬇️ | Rank declined (moved down) |
| ✅ | No changes detected |

## Commands

| Command | Description |
|---------|-------------|
| `bun run holdings-monitor.ts` | Run monitor once manually |
| `./setup.sh` | Install and start automatic monitoring |
| `tail -f holdings.log` | View live logs |
| `launchctl unload ~/Library/LaunchAgents/com.situational.awareness.monitor.plist` | Stop monitoring |
| `launchctl load ~/Library/LaunchAgents/com.situational.awareness.monitor.plist` | Start monitoring |

## Files

- `holdings-monitor.ts` - Main monitoring script
- `com.situational.awareness.monitor.plist` - Launch agent configuration
- `setup.sh` - Setup script for automatic monitoring
- `holdings.log` - Output log file (created after first run)
- `holdings-data.json` - Stored holdings data for change detection

## Technical Details

- **Browser**: Playwright with Chromium (headless mode)
- **Target**: WhaleWisdom specific table selector
- **Frequency**: Every hour (3600 seconds)
- **Platform**: macOS Launch Agent
- **Runtime**: Bun
- **Change Detection**: Compares current run with `holdings-data.json`
- **Notifications**: macOS `osascript` desktop notifications

## Data Source

Extracts from the main holdings table at:
```
https://whalewisdom.com/filer/situational-awareness-lp
```

Uses specific DOM selector to ensure correct data extraction:
```javascript
"#app > div > main > div > div > div > div.row.row--dense > div > div.v-window.v-item-group.theme--light.v-tabs-items > div > div.v-window-item.v-window-item--active > section > div > div > div.v-card.v-card--flat.v-sheet.theme--light > div.v-data-table.elevation-1.v-data-table--dense.v-data-table--fixed-header.v-data-table--has-top.v-data-table--has-bottom.theme--light > div.v-data-table__wrapper > table"
```

## Requirements

- macOS
- Bun runtime
- Internet connection
- Playwright dependencies (auto-installed)

## Troubleshooting

**Monitor not running?**
```bash
launchctl list | grep situational
```

**Check logs:**
```bash
tail -f holdings.log
```

**Manual test:**
```bash
bun run holdings-monitor.ts
```

**Reset change detection:**
```bash
rm holdings-data.json
```

**Reinstall:**
```bash
launchctl unload ~/Library/LaunchAgents/com.situational.awareness.monitor.plist
./setup.sh
```
