(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const hudBottom = document.getElementById("hudBottom");
  const hudLevel = document.getElementById("hudLevel");
  const hudLevelName = document.getElementById("hudLevelName");
  const hudShards = document.getElementById("hudShards");
  const hudCollectors = document.getElementById("hudCollectors");
  const hudDayLabel = document.getElementById("hudDayLabel");
  const hudDayBar = document.getElementById("hudDayBar");
  const hudStabilityLabel = document.getElementById("hudStabilityLabel");
  const hudStabilityBar = document.getElementById("hudStabilityBar");
  const hudBeam = document.getElementById("hudBeam");
  const hudSelectedShard = document.getElementById("hudSelectedShard");
  const hudHazardWarning = document.getElementById("hudHazardWarning");

  const overlays = {
    TITLE: document.getElementById("overlayTitle"),
    PAUSED: document.getElementById("overlayPause"),
    LEVEL_COMPLETE: document.getElementById("overlayLevelComplete"),
    GAME_OVER: document.getElementById("overlayGameOver"),
    VICTORY: document.getElementById("overlayVictory"),
  };

  const overlayLevelSelect = document.getElementById("overlayLevelSelect");
  const overlayControls = document.getElementById("overlayControls");
  const levelList = document.getElementById("levelList");

  const levelCompleteTitle = document.getElementById("levelCompleteTitle");
  const levelCompleteStats = document.getElementById("levelCompleteStats");
  const victoryStats = document.getElementById("victoryStats");

  // Dynamically render Level Select cards reflecting completion & unlock status
  function renderLevelSelect() {
    levelList.innerHTML = "";
    Kaleido.LEVELS.forEach((lvl, idx) => {
      const unlocked = game.state.isLevelUnlocked(idx);
      const completed = game.state.completedLevels.has(idx);
      const btn = document.createElement("button");
      btn.className = "level-card";
      btn.disabled = !unlocked;
      btn.style.opacity = unlocked ? "1" : "0.5";
      btn.style.cursor = unlocked ? "pointer" : "not-allowed";
      const badgeText = completed
        ? "Completed ✓"
        : unlocked
          ? `${lvl.shards.length} Shards`
          : "Locked 🔒";
      btn.innerHTML = `
        <div>
          <div class="level-card-num">Chamber ${lvl.id}</div>
          <div class="level-card-name">${lvl.name}</div>
        </div>
        <span class="level-card-badge">${badgeText}</span>
      `;
      if (unlocked) {
        btn.addEventListener("click", () => {
          overlayLevelSelect.classList.add("hidden");
          game.startLevel(idx);
        });
      }
      levelList.appendChild(btn);
    });
  }

  const game = new Kaleido.Game(canvas, {
    onUpdate(info) {
      hudLevel.textContent = `Level ${info.levelId}`;
      hudLevelName.textContent = info.levelName;
      hudShards.textContent = `Shards ${info.shardsCollected}/${info.shardsTotal}`;
      if (hudCollectors) {
        hudCollectors.textContent = `Lit ${info.collectorsLit}/${info.collectorsTotal}`;
        hudCollectors.classList.toggle(
          "active",
          info.collectorsTotal > 0 && info.collectorsLit === info.collectorsTotal
        );
      }
      if (hudDayLabel && hudDayBar) {
        const pct = Math.round((info.dayProgress || 0) * 100);
        const phase = pct < 30 ? "Dawn" : pct < 70 ? "Noon" : "Dusk";
        hudDayLabel.textContent = `${phase} ${pct}%`;
        hudDayBar.style.width = `${pct}%`;
      }
      if (hudStabilityLabel && hudStabilityBar) {
        const stab = Math.round(info.stability ?? 100);
        hudStabilityLabel.textContent = `Stability ${stab}%`;
        hudStabilityBar.style.width = `${stab}%`;
        hudStabilityBar.classList.toggle("low", stab < 35);
      }
      hudBeam.textContent = info.receiverActive ? "Beam: Aligned" : "Beam: Dim";
      hudBeam.classList.toggle("active", info.receiverActive);
      if (hudSelectedShard) {
        hudSelectedShard.textContent = info.selectedShardId
          ? `Shard: ${info.selectedShardId.toUpperCase()} • ${info.selectedShardAngleDeg}°`
          : "Shard: None Selected";
      }
      if (hudHazardWarning) {
        if (info.hazardText) {
          hudHazardWarning.textContent = info.hazardText;
          hudHazardWarning.classList.remove("hidden");
        } else {
          hudHazardWarning.classList.add("hidden");
        }
      }
      if (levelCompleteTitle) {
        levelCompleteTitle.textContent =
          info.levelId === 1 ? "First Refraction Complete!" : `Chamber ${info.levelId} Complete`;
      }
      const stab = Math.round(info.stability ?? 100);
      const dayPct = Math.round((info.dayProgress || 0) * 100);
      levelCompleteStats.textContent = `Shards: ${info.shardsCollected}/${info.shardsTotal} • Stability: ${stab}% • Daylight: ${dayPct}%`;
    },
  });

  function syncOverlays(state) {
    Object.values(overlays).forEach((el) => el.classList.add("hidden"));
    overlayLevelSelect.classList.add("hidden");
    overlayControls.classList.add("hidden");

    const activeOverlay = overlays[state.mode];
    if (activeOverlay) {
      activeOverlay.classList.remove("hidden");
    }
    hud.classList.toggle("hidden", state.mode === Kaleido.STATES.TITLE);
    if (hudBottom) {
      hudBottom.classList.toggle("hidden", state.mode !== Kaleido.STATES.PLAYING);
    }

    if (state.mode === Kaleido.STATES.VICTORY) {
      victoryStats.textContent = `Total shards collected: ${state.totalShardsCollected} • Time: ${state.elapsedTime.toFixed(1)}s`;
    }
  }

  game.state.subscribe(syncOverlays);
  syncOverlays(game.state);

  // Wire UI buttons
  document.getElementById("btnStart").addEventListener("click", () => game.startNewGame());
  document.getElementById("btnLevelSelect").addEventListener("click", () => {
    renderLevelSelect();
    overlays.TITLE.classList.add("hidden");
    overlayLevelSelect.classList.remove("hidden");
  });
  document.getElementById("btnControls").addEventListener("click", () => {
    overlays.TITLE.classList.add("hidden");
    overlayControls.classList.remove("hidden");
  });
  document.getElementById("btnRestartMenu").addEventListener("click", () => game.startNewGame());
  document.getElementById("btnBackFromLevels").addEventListener("click", () => {
    overlayLevelSelect.classList.add("hidden");
    overlays.TITLE.classList.remove("hidden");
  });
  document.getElementById("btnBackFromControls").addEventListener("click", () => {
    overlayControls.classList.add("hidden");
    overlays.TITLE.classList.remove("hidden");
  });
  document.getElementById("btnReset").addEventListener("click", () => game.restartCurrentLevel());
  document.getElementById("btnPause").addEventListener("click", () => game.state.togglePause());
  document.getElementById("btnResume").addEventListener("click", () => game.state.togglePause());
  document.getElementById("btnRestartPause").addEventListener("click", () => game.restartCurrentLevel());
  document.getElementById("btnNextLevel").addEventListener("click", () => game.nextLevel());
  document.getElementById("btnReplayLevel").addEventListener("click", () => game.restartCurrentLevel());
  document.getElementById("btnRetry").addEventListener("click", () => game.restartCurrentLevel());
  document.getElementById("btnPlayAgain").addEventListener("click", () => game.startNewGame());

  // Responsive scaling on resize
  window.addEventListener("resize", () => game.renderer.resize());

  // Kick off game loop
  game.startLoop();
})(window);
