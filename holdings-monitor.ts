#!/usr/bin/env bun

import { chromium } from "playwright";
import { writeFileSync, readFileSync, existsSync } from "fs";

interface Holding {
  rank: number;
  symbol: string;
  optionType: string;
  percentage: number;
}

function sendNotification(title: string, message: string) {
  try {
    Bun.spawn([
      "osascript", 
      "-e", 
      `display notification "${message}" with title "${title}"`
    ]);
  } catch (error) {
    console.log("Could not send notification:", error);
  }
}

function compareHoldings(current: Holding[], previous: Holding[]): string[] {
  const changes: string[] = [];
  
  // Check for new holdings
  for (const holding of current) {
    const prev = previous.find(p => p.symbol === holding.symbol);
    if (!prev) {
      changes.push(`🆕 NEW: ${holding.symbol} ${holding.optionType} at ${holding.percentage}% (rank ${holding.rank})`);
    } else {
      // Check for changes in existing holdings
      if (Math.abs(holding.percentage - prev.percentage) > 0.01) {
        const direction = holding.percentage > prev.percentage ? "📈" : "📉";
        changes.push(`${direction} ${holding.symbol}: ${prev.percentage}% → ${holding.percentage}% (${(holding.percentage - prev.percentage).toFixed(2)}%)`);
      }
      if (holding.rank !== prev.rank) {
        const direction = holding.rank < prev.rank ? "⬆️" : "⬇️";
        changes.push(`${direction} ${holding.symbol}: rank ${prev.rank} → ${holding.rank}`);
      }
    }
  }
  
  // Check for removed holdings
  for (const prev of previous) {
    if (!current.find(c => c.symbol === prev.symbol)) {
      changes.push(`❌ REMOVED: ${prev.symbol} ${prev.optionType} (was ${prev.percentage}%)`);
    }
  }
  
  return changes;
}

async function getLiveHoldings() {
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });
  
  const page = await context.newPage();
  
  try {
    await page.goto("https://whalewisdom.com/filer/situational-awareness-lp", { 
      waitUntil: 'domcontentloaded',
      timeout: 20000 
    });
    
    await page.waitForTimeout(3000);
    
    const seeAllButton = page.locator('text=SEE ALL HOLDINGS').first();
    if (await seeAllButton.isVisible({ timeout: 5000 })) {
      await seeAllButton.click();
      await page.waitForTimeout(4000);
    }
    
    const tableSelector = "#app > div > main > div > div > div > div.row.row--dense > div > div.v-window.v-item-group.theme--light.v-tabs-items > div > div.v-window-item.v-window-item--active > section > div > div > div.v-card.v-card--flat.v-sheet.theme--light > div.v-data-table.elevation-1.v-data-table--dense.v-data-table--fixed-header.v-data-table--has-top.v-data-table--has-bottom.theme--light > div.v-data-table__wrapper > table";
    
    await page.waitForSelector(tableSelector, { timeout: 10000 });
    
    const holdings = await page.evaluate((selector) => {
      const table = document.querySelector(selector);
      if (!table) return [];
      
      const results = [];
      const rows = table.querySelectorAll('tbody tr');
      
      for (const row of rows) {
        const cells = row.querySelectorAll('td');
        
        if (cells.length >= 8) {
          const firstCell = cells[0];
          const link = firstCell.querySelector('a');
          
          if (link) {
            const symbol = link.textContent?.trim();
            const strong = firstCell.querySelector('strong');
            const optionType = strong?.textContent?.trim() || "STOCK";
            
            const portfolioCell = cells[5];
            const portfolioText = portfolioCell?.textContent?.trim() || '';
            const percentMatch = portfolioText.match(/(\d+\.\d+)%/);
            
            const rankCell = cells[7];
            const rankText = rankCell?.textContent?.trim() || '';
            const rank = parseInt(rankText) || 0;
            
            if (symbol && percentMatch && rank > 0) {
              results.push({
                rank,
                symbol,
                optionType,
                percentage: parseFloat(percentMatch[1])
              });
            }
          }
        }
      }
      
      return results.sort((a, b) => a.rank - b.rank);
    }, tableSelector);
    
    if (holdings.length > 0) {
      const timestamp = new Date().toISOString();
      
      // Load previous data if exists
      let previousHoldings: Holding[] = [];
      if (existsSync('holdings-data.json')) {
        try {
          const prevData = JSON.parse(readFileSync('holdings-data.json', 'utf-8'));
          previousHoldings = prevData.holdings || [];
        } catch (e) {
          console.log("Could not load previous data");
        }
      }
      
      // Compare with previous data
      const changes = compareHoldings(holdings, previousHoldings);
      
      console.log("=".repeat(70));
      console.log("SITUATIONAL AWARENESS LP - LIVE HOLDINGS");
      console.log(timestamp);
      console.log("=".repeat(70));
      
      if (changes.length > 0) {
        console.log("\n🔄 CHANGES DETECTED:");
        changes.forEach(change => console.log(change));
        console.log();
        
        // Send notification ONLY when there are changes
        const changeCount = changes.length;
        const topHolding = holdings[0];
        sendNotification(
          "Holdings Changed!", 
          `${changeCount} changes detected. Top: ${topHolding.symbol} ${topHolding.optionType} (${topHolding.percentage}%)`
        );
        
        console.log("Rank | Symbol | Type     | Portfolio %");
        console.log("-".repeat(40));
        
        holdings.forEach(holding => {
          const rank = holding.rank.toString().padStart(2);
          const symbol = holding.symbol.padEnd(6);
          const type = holding.optionType.padEnd(8);
          const percent = holding.percentage.toFixed(2).padStart(6) + '%';
          
          console.log(`${rank}   | ${symbol} | ${type} | ${percent}`);
        });
        
        console.log();
        console.log(`Total holdings: ${holdings.length}`);
        
        const options = holdings.filter(h => h.optionType !== "STOCK");
        if (options.length > 0) {
          console.log("\nOptions Positions:");
          options.forEach(h => console.log(`  ${h.symbol} ${h.optionType}: ${h.percentage}%`));
        }
        
      } else if (previousHoldings.length > 0) {
        console.log("\n✅ No changes since last run");
        // NO notification for no changes
        
      } else {
        // First run - show all data and send notification
        console.log("\n🔄 FIRST RUN - INITIAL DATA:");
        console.log();
        
        const topHolding = holdings[0];
        sendNotification(
          "Holdings Monitor Started", 
          `Monitoring ${holdings.length} holdings. Top: ${topHolding.symbol} ${topHolding.optionType} (${topHolding.percentage}%)`
        );
        
        console.log("Rank | Symbol | Type     | Portfolio %");
        console.log("-".repeat(40));
        
        holdings.forEach(holding => {
          const rank = holding.rank.toString().padStart(2);
          const symbol = holding.symbol.padEnd(6);
          const type = holding.optionType.padEnd(8);
          const percent = holding.percentage.toFixed(2).padStart(6) + '%';
          
          console.log(`${rank}   | ${symbol} | ${type} | ${percent}`);
        });
        
        console.log();
        console.log(`Total holdings: ${holdings.length}`);
        
        const options = holdings.filter(h => h.optionType !== "STOCK");
        if (options.length > 0) {
          console.log("\nOptions Positions:");
          options.forEach(h => console.log(`  ${h.symbol} ${h.optionType}: ${h.percentage}%`));
        }
      }
      
      // Save current data
      const dataToSave = {
        timestamp,
        holdings
      };
      writeFileSync('holdings-data.json', JSON.stringify(dataToSave, null, 2));
      
    } else {
      console.log("No holdings data found");
      sendNotification("Holdings Monitor Error", "No holdings data found");
    }
    
  } catch (error) {
    console.error("Error:", error.message);
    sendNotification("Holdings Monitor Error", `Error: ${error.message}`);
  } finally {
    await browser.close();
  }
}

getLiveHoldings();
