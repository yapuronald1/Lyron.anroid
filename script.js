const $ = (s) => document.querySelector(s);
const audio = $("#audio");

// Limpia cualquier dato previo del navegador al iniciar (modo recién instalada)
(function purgeStoredData() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("lyron-"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
})();

const DEFAULT_PROFILE = "Mi perfil";
let songs = [], currentIndex = -1, filter = "all", query = "", sortMode = "default";
let shuffle = false, repeatMode = "off"; // off | all | one
let sleepEndsAt = 0, sleepInterval = null;
let profile = DEFAULT_PROFILE;
let lang = "es";
let data = createEmptyData();
let lastTick = 0;
let activeArtLayer = 0;
let isSeeking = false;
let audioCtx, bassFilter, midFilter, trebleFilter, mediaSource;
let deferredInstallPrompt = null;

function createEmptyData() {
  return { favorites: [], plays: {}, totalPlays: 0, seconds: 0, recent: [] };
}

function save() {
  // No-op: todo vive solo en memoria durante la sesión actual
}

/* =========================================================
   DICCIONARIO DE TRADUCCIÓN COMPLETA (ES / EN)
   ========================================================= */
const I18N = {
  es: {
    openMenu: "Abrir menú",
    switchProfile: "Cambiar perfil",
    installApp: "Instalar aplicación",
    personalLibrary: "Biblioteca personal",
    appearance: "Apariencia y Temas",
    options: "Opciones y Audio",
    sleepTimer: "Temporizador",
    language: "Idioma",
    stats: "Estadísticas",
    statsShort: "Stats",
    premium: "Comprar Premium",
    eyebrowHome: "TU ESPACIO MUSICAL",
    heroTitleHTML: 'Escucha tu<br><span>propio ritmo.</span>',
    heroSub: "Tu música, tu ambiente, tu Lyron.",
    addMusic: "Añadir música",
    fromDevice: "Desde tu dispositivo",
    myLibrary: "Mi biblioteca",
    exploreSongs: "Explora tus canciones",
    recentlyPlayed: "Reproducido recientemente",
    seeAll: "Ver todo",
    eyebrowCollection: "TU COLECCIÓN",
    myMusic: "Mi música",
    sort: "Ordenar",
    addFiles: "Añadir archivos",
    searchPlaceholder: "Buscar canciones, artistas o álbumes...",
    all: "Todas",
    favorites: "Favoritas",
    artists: "Artistas",
    eyebrowActivity: "TU ACTIVIDAD",
    plays: "Reproducciones",
    minutes: "Minutos escuchados",
    unique: "Canciones únicas",
    mostPlayed: "Más escuchadas",
    eyebrowChosen: "TUS ELEGIDAS",
    noPlayback: "Sin reproducción",
    selectSong: "Selecciona una canción",
    previous: "Anterior",
    playPause: "Reproducir o pausar",
    next: "Siguiente",
    minimize: "Minimizar",
    nowPlaying: "REPRODUCIENDO AHORA",
    localLibrary: "Biblioteca local",
    localFile: "Archivo local",
    unknownArtist: "Artista desconocido",
    favorite: "Favorito",
    shuffle: "Aleatorio",
    repeat: "Repetir",
    queue: "Cola de reproducción",
    timerShort: "Timer",
    home: "Inicio",
    music: "Música",
    emptyRecent: "Aún no has reproducido música.",
    emptyLibrary: "Añade archivos de audio para comenzar.",
    emptySearch: "No se encontraron canciones.",
    emptyArtists: "No se encontraron artistas.",
    emptyFavorites: "Aún no tienes canciones favoritas.",
    emptyStats: "Todavía no hay datos de reproducción.",
    queueEmpty: "La cola está vacía.",
    playTitle: "Reproducir",
    profileTitle: "Perfil",
    profileDesc: "Este perfil es temporal y se reiniciará al volver a abrir la app.",
    saveProfile: "Aplicar nombre",
    darkMode: "Modo oscuro",
    lightMode: "Modo claro",
    accentLabel: "Color de acento (Estilo Namida):",
    sleepTitle: "Temporizador de apagado",
    sleepDesc: "Pausa automáticamente la música al terminar el tiempo elegido.",
    minutesUnit: "minutos",
    disableTimer: "Desactivar temporizador",
    premiumTitle: "Lyron Premium",
    premiumDesc: "Todas las funciones visuales y de audio están desbloqueadas en esta edición.",
    understood: "Entendido",
    optionsTitle: "Opciones y Audio",
    stopPlayback: "■ Detener reproducción",
    speedLabel: "Velocidad",
    eqTitle: "Ecualizador (dB)",
    bass: "Graves",
    mid: "Medios",
    treble: "Agudos",
    editTrackTitle: "Editar pista actual",
    titlePlaceholder: "Título",
    artistPlaceholder: "Artista",
    saveTags: "Guardar etiquetas",
    exportStats: "Exportar stats JSON",
    resetStats: "Borrar stats"
  },
  en: {
    openMenu: "Open menu",
    switchProfile: "Switch profile",
    installApp: "Install app",
    personalLibrary: "Personal library",
    appearance: "Appearance & Themes",
    options: "Options & Audio",
    sleepTimer: "Sleep Timer",
    language: "Language",
    stats: "Statistics",
    statsShort: "Stats",
    premium: "Get Premium",
    eyebrowHome: "YOUR MUSIC SPACE",
    heroTitleHTML: 'Listen to your<br><span>own rhythm.</span>',
    heroSub: "Your music, your vibe, your Lyron.",
    addMusic: "Add music",
    fromDevice: "From your device",
    myLibrary: "My library",
    exploreSongs: "Explore your songs",
    recentlyPlayed: "Recently played",
    seeAll: "See all",
    eyebrowCollection: "YOUR COLLECTION",
    myMusic: "My music",
    sort: "Sort",
    addFiles: "Add files",
    searchPlaceholder: "Search songs, artists or albums...",
    all: "All",
    favorites: "Favorites",
    artists: "Artists",
    eyebrowActivity: "YOUR ACTIVITY",
    plays: "Plays",
    minutes: "Minutes listened",
    unique: "Unique songs",
    mostPlayed: "Most played",
    eyebrowChosen: "YOUR PICKS",
    noPlayback: "Not playing",
    selectSong: "Select a song",
    previous: "Previous",
    playPause: "Play or pause",
    next: "Next",
    minimize: "Minimize",
    nowPlaying: "NOW PLAYING",
    localLibrary: "Local library",
    localFile: "Local file",
    unknownArtist: "Unknown artist",
    favorite: "Favorite",
    shuffle: "Shuffle",
    repeat: "Repeat",
    queue: "Play queue",
    timerShort: "Timer",
    home: "Home",
    music: "Music",
    emptyRecent: "You haven't played any music yet.",
    emptyLibrary: "Add audio files to get started.",
    emptySearch: "No songs found.",
    emptyArtists: "No artists found.",
    emptyFavorites: "You don't have any favorite songs yet.",
    emptyStats: "No playback data yet.",
    queueEmpty: "The queue is empty.",
    playTitle: "Play",
    profileTitle: "Profile",
    profileDesc: "This profile is temporary and resets when you reopen the app.",
    saveProfile: "Apply name",
    darkMode: "Dark mode",
    lightMode: "Light mode",
    accentLabel: "Accent color (Namida Style):",
    sleepTitle: "Sleep timer",
    sleepDesc: "Automatically pauses playback when the selected time runs out.",
    minutesUnit: "minutes",
    disableTimer: "Turn off timer",
    premiumTitle: "Lyron Premium",
    premiumDesc: "All visual and audio features are unlocked in this edition.",
    understood: "Got it",
    optionsTitle: "Options & Audio",
    stopPlayback: "■ Stop playback",
    speedLabel: "Speed",
    eqTitle: "Equalizer (dB)",
    bass: "Bass",
    mid: "Mid",
    treble: "Treble",
    editTrackTitle: "Edit current track",
    titlePlaceholder: "Title",
    artistPlaceholder: "Artist",
    saveTags: "Save tags",
    exportStats: "Export stats JSON",
    resetStats: "Clear stats"
  }
};

function t(key) {
  return I18N[lang]?.[key] ?? I18N.es[key] ?? key;
}

function applyLanguage(newLang) {
  lang = newLang === "en" ? "en" : "es";
  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });

  $("#heroTitle").innerHTML = t("heroTitleHTML");

  const current = songs[currentIndex];
  if (!current) {
    $("#nowTitle").textContent = t("noPlayback");
    $("#nowArtist").textContent = t("selectSong");
    $("#fpTitle").textContent = t("noPlayback");
    $("#fpArtist").textContent = t("unknownArtist");
    $("#fpAlbum").textContent = t("localLibrary");
  }

  if (!sleepEndsAt) {
    $("#fpSleepLabel").textContent = t("timerShort");
  }

  renderAll();
}

/* =========================================================
   INSTALACIÓN PWA (BEFOREINSTALLPROMPT + SERVICE WORKER)
   ========================================================= */
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  $("#installAppBtn")?.classList.remove("hidden");
  $("#drawerInstallBtn")?.classList.remove("hidden");
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  $("#installAppBtn")?.classList.add("hidden");
  $("#drawerInstallBtn")?.classList.add("hidden");
});

async function triggerInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $("#installAppBtn")?.classList.add("hidden");
  $("#drawerInstallBtn")?.classList.add("hidden");
}

$("#installAppBtn")?.addEventListener("click", triggerInstall);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

/* =========================================================
   LLUVIA AMBIENTAL OPTIMIZADA EN EL LADO DERECHO (CANVAS)
   ========================================================= */
function initRightRain() {
  const canvas = $("#rainCanvas");
  if (!canvas) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    canvas.style.display = "none";
    return;
  }

  const ctx = canvas.getContext("2d", { alpha: true });
  const DROP_COUNT = window.innerWidth < 600 ? 34 : 58;
  const drops = new Array(DROP_COUNT);
  let w = 0, h = 0, rafId = null, lastTime = 0;

  function resetDrop(d, initial = false) {
    d.x = Math.random() * w;
    d.y = initial ? Math.random() * h : -20 - Math.random() * 140;
    d.len = 12 + Math.random() * 20;
    d.speed = 320 + Math.random() * 340;
    d.wind = -28 - Math.random() * 22;
    d.alpha = 0.14 + Math.random() * 0.28;
    d.width = 0.8 + Math.random() * 0.9;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  for (let i = 0; i < DROP_COUNT; i++) {
    drops[i] = {};
    resetDrop(drops[i], true);
  }

  function frame(now) {
    const dt = Math.min((now - (lastTime || now)) / 1000, 0.05);
    lastTime = now;

    ctx.clearRect(0, 0, w, h);
    const isLight = document.body.classList.contains("light-theme");
    ctx.lineCap = "round";

    for (let i = 0; i < DROP_COUNT; i++) {
      const d = drops[i];
      d.x += d.wind * dt;
      d.y += d.speed * dt;

      if (d.y > h + 25 || d.x < -30) {
        resetDrop(d, false);
        continue;
      }

      ctx.strokeStyle = isLight
        ? `rgba(82, 96, 145, ${d.alpha * 0.85})`
        : `rgba(186, 206, 255, ${d.alpha})`;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.wind * 0.032, d.y + d.len);
      ctx.stroke();
    }

    rafId = requestAnimationFrame(frame);
  }

  const start = () => {
    if (!rafId && !document.hidden) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  };

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  start();
}

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #6c5ce7 0%, #00cec9 100%)",
  "linear-gradient(135deg, #ff7675 0%, #fdcb6e 100%)",
  "linear-gradient(135deg, #a29bfe 0%, #fd79a8 100%)",
  "linear-gradient(135deg, #0984e3 0%, #6c5ce7 100%)",
  "linear-gradient(135deg, #00b894 0%, #0984e3 100%)",
  "linear-gradient(135deg, #e17055 0%, #d63031 100%)"
];

function getFallbackStyle(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length];
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/* =========================================================
   EXTRACTOR DE METADATOS Y PORTADAS (ID3v2 / MP4 / FLAC)
   ========================================================= */
function decodeTextFrame(bytes, start, end) {
  const enc = bytes[start];
  const slice = bytes.slice(start + 1, end);
  try {
    if (enc === 1 || enc === 2) return new TextDecoder("utf-16").decode(slice).replace(/\0/g, "").trim();
    if (enc === 3) return new TextDecoder("utf-8").decode(slice).replace(/\0/g, "").trim();
    return new TextDecoder("iso-8859-1").decode(slice).replace(/\0/g, "").trim();
  } catch {
    return "";
  }
}

async function extractMetadata(file) {
  const meta = { title: "", artist: "", album: "", cover: null };
  try {
    const slice = await file.slice(0, 786432).arrayBuffer();
    const bytes = new Uint8Array(slice);

    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      const version = bytes[3];
      const tagSize = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
      let pos = 10;
      const limit = Math.min(bytes.length, tagSize + 10);

      while (pos + 10 < limit) {
        const frameId = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
        if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

        const frameSize = version === 4
          ? ((bytes[pos + 4] & 0x7f) << 21) | ((bytes[pos + 5] & 0x7f) << 14) | ((bytes[pos + 6] & 0x7f) << 7) | (bytes[pos + 7] & 0x7f)
          : (bytes[pos + 4] << 24) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];

        if (frameSize <= 0 || pos + 10 + frameSize > limit) break;
        const dataStart = pos + 10;
        const dataEnd = dataStart + frameSize;

        if (frameId === "TIT2") meta.title = decodeTextFrame(bytes, dataStart, dataEnd);
        else if (frameId === "TPE1") meta.artist = decodeTextFrame(bytes, dataStart, dataEnd);
        else if (frameId === "TALB") meta.album = decodeTextFrame(bytes, dataStart, dataEnd);
        else if (frameId === "APIC" && !meta.cover) {
          const encoding = bytes[dataStart];
          let p = dataStart + 1;
          while (p < dataEnd && bytes[p] !== 0) p++;
          const mime = new TextDecoder().decode(bytes.slice(dataStart + 1, p)) || "image/jpeg";
          p += 2;
          if (encoding === 1 || encoding === 2) {
            while (p + 1 < dataEnd && !(bytes[p] === 0 && bytes[p + 1] === 0)) p += 2;
            p += 2;
          } else {
            while (p < dataEnd && bytes[p] !== 0) p++;
            p += 1;
          }
          if (p < dataEnd) {
            meta.cover = URL.createObjectURL(new Blob([bytes.slice(p, dataEnd)], { type: mime }));
          }
        }
        pos += 10 + frameSize;
      }
    }

    if (!meta.cover) {
      for (let i = 0; i < bytes.length - 12; i++) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
          for (let j = i + 4; j < bytes.length - 1; j++) {
            if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
              meta.cover = URL.createObjectURL(new Blob([bytes.slice(i, j + 2)], { type: "image/jpeg" }));
              break;
            }
          }
          if (meta.cover) break;
        }
        if (bytes[i] === 0x89 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x4e && bytes[i + 3] === 0x47) {
          for (let j = i + 8; j < bytes.length - 8; j++) {
            if (bytes[j] === 0x49 && bytes[j + 1] === 0x45 && bytes[j + 2] === 0x4e && bytes[j + 3] === 0x44) {
              meta.cover = URL.createObjectURL(new Blob([bytes.slice(i, j + 8)], { type: "image/png" }));
              break;
            }
          }
          if (meta.cover) break;
        }
      }
    }
  } catch {
    return meta;
  }
  return meta;
}

function updateHeroArt(song) {
  const layers = [$("#heroArtA"), $("#heroArtB")];
  const nextIndex = activeArtLayer === 0 ? 1 : 0;
  const nextEl = layers[nextIndex];
  const prevEl = layers[activeArtLayer];

  if (song && song.cover) {
    nextEl.style.backgroundImage = `url("${song.cover}")`;
    nextEl.innerHTML = "";
  } else {
    const gradient = song ? getFallbackStyle(song.name) : "linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)";
    nextEl.style.backgroundImage = gradient;
    nextEl.innerHTML = `<span class="hero-art-symbol">♫</span>`;
  }

  requestAnimationFrame(() => {
    nextEl.classList.add("is-visible");
    prevEl.classList.remove("is-visible");
    activeArtLayer = nextIndex;
  });

  const fpImg = $("#fpArtImg");
  const fpAmbient = $("#fpAmbient");
  if (song && song.cover) {
    fpImg.style.backgroundImage = `url("${song.cover}")`;
    fpImg.textContent = "";
    fpAmbient.style.backgroundImage = `url("${song.cover}")`;
  } else {
    const grad = song ? getFallbackStyle(song.name) : "linear-gradient(135deg, var(--accent), var(--accent2))";
    fpImg.style.backgroundImage = grad;
    fpImg.textContent = "♫";
    fpAmbient.style.backgroundImage = grad;
  }
}

function setProfile(name) {
  profile = name.trim() || DEFAULT_PROFILE;
  $("#profileName").textContent = profile;
  $("#drawerAvatar").textContent = profile[0].toUpperCase();
  $("#profileBtn").textContent = profile[0].toUpperCase();
  renderAll();
}

function openDrawer() { $("#drawer").classList.add("open"); $("#scrim").classList.add("show"); }
function closeDrawer() { $("#drawer").classList.remove("open"); $("#scrim").classList.remove("show"); }

function openFullPlayer() {
  if (currentIndex < 0) return;
  $("#fullPlayer").classList.add("open");
  $("#fullPlayer").setAttribute("aria-hidden", "false");
}

function closeFullPlayer() {
  $("#fullPlayer").classList.remove("open");
  $("#fullPlayer").setAttribute("aria-hidden", "true");
}

function navigate(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + page));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.page === page));
  const idx = ["home", "music", "favorites", "stats"].indexOf(page);
  const indicator = $("#tabIndicator");
  if (indicator && idx >= 0) {
    indicator.style.left = `calc(1.5% + ${idx * 25}%)`;
    indicator.classList.remove("is-morphing");
    void indicator.offsetWidth;
    indicator.classList.add("is-morphing");
  }
  if (page === "stats") renderStats();
}

function initLiquidNavBar() {
  const bar = $("#tabbar");
  if (!bar) return;
  const setCoords = (e) => {
    const rect = bar.getBoundingClientRect();
    bar.style.setProperty("--nav-x", `${(e.clientX - rect.left).toFixed(1)}px`);
    bar.style.setProperty("--nav-y", `${(e.clientY - rect.top).toFixed(1)}px`);
    bar.classList.add("is-hovering");
  };
  bar.addEventListener("pointermove", setCoords);
  bar.addEventListener("pointerdown", setCoords);
  const leave = () => bar.classList.remove("is-hovering");
  bar.addEventListener("pointerleave", leave);
  bar.addEventListener("pointercancel", leave);
}

function addFiles() { $("#audioFiles").click(); }

async function addSong(file) {
  const id = `${file.name}-${file.size}`;
  if (songs.some(s => s.id === id)) return;
  const url = URL.createObjectURL(file);
  const meta = await extractMetadata(file);
  songs.push({
    id,
    name: meta.title || file.name.replace(/\.[^.]+$/, ""),
    artist: meta.artist || "",
    album: meta.album || "",
    url,
    cover: meta.cover,
    file
  });
}

function getSongArtist(s) {
  return s.artist || t("localFile");
}

function getSortedSongs(arr) {
  const copy = [...arr];
  if (sortMode === "az") copy.sort((a, b) => a.name.localeCompare(b.name));
  else if (sortMode === "plays") copy.sort((a, b) => (data.plays[b.id] || 0) - (data.plays[a.id] || 0));
  return copy;
}

function renderSongs() {
  const list = $("#songList"), fav = $("#favoriteList"), recent = $("#recentList");

  if (filter === "artists") {
    list.innerHTML = "";
    const groups = {};
    songs.filter(s => s.name.toLowerCase().includes(query) || getSongArtist(s).toLowerCase().includes(query)).forEach(s => {
      const a = getSongArtist(s);
      (groups[a] ||= []).push(s);
    });
    const artistNames = Object.keys(groups).sort((a, b) => a.localeCompare(b));
    if (!artistNames.length) {
      list.textContent = songs.length ? t("emptyArtists") : t("emptyLibrary");
    } else {
      artistNames.forEach(artist => {
        const header = document.createElement("div");
        header.className = "section-heading";
        header.innerHTML = `<h2>${artist}</h2><small>${groups[artist].length}</small>`;
        list.append(header);
        groups[artist].forEach(s => list.append(songElement(s)));
      });
    }
  } else {
    const filtered = songs.filter(s =>
      (filter === "all" || data.favorites.includes(s.id)) &&
      (s.name.toLowerCase().includes(query) || getSongArtist(s).toLowerCase().includes(query))
    );
    const shown = getSortedSongs(filtered);
    list.innerHTML = "";
    shown.forEach(s => list.append(songElement(s)));
    if (!shown.length) list.textContent = songs.length ? t("emptySearch") : t("emptyLibrary");
  }

  fav.innerHTML = "";
  const fs = songs.filter(s => data.favorites.includes(s.id));
  fs.forEach(s => fav.append(songElement(s)));
  if (!fs.length) fav.textContent = t("emptyFavorites");

  recent.innerHTML = "";
  const rs = data.recent.map(id => songs.find(s => s.id === id)).filter(Boolean).slice(0, 4);
  rs.forEach(s => recent.append(songElement(s)));
  if (!rs.length) recent.textContent = t("emptyRecent");
}

function songElement(s) {
  const row = document.createElement("div");
  const isPlaying = currentIndex >= 0 && songs[currentIndex]?.id === s.id;
  row.className = isPlaying ? "song is-playing" : "song";

  const art = document.createElement("div");
  art.className = "song-art";
  if (s.cover) {
    art.style.backgroundImage = `url("${s.cover}")`;
    art.textContent = "";
  } else {
    art.textContent = "♫";
  }

  const info = document.createElement("div");
  info.className = "song-info";
  info.style.cursor = "pointer";
  info.onclick = () => playSong(s);

  const title = document.createElement("strong");
  title.textContent = s.name;

  const artist = document.createElement("small");
  artist.textContent = getSongArtist(s);
  info.append(title, artist);

  const play = document.createElement("button");
  play.textContent = isPlaying && !audio.paused ? "Ⅱ" : "▶";
  play.title = t("playTitle");
  play.onclick = () => isPlaying ? (audio.paused ? audio.play() : audio.pause()) : playSong(s);

  const heart = document.createElement("button");
  heart.className = "heart";
  heart.textContent = data.favorites.includes(s.id) ? "♥" : "♡";
  heart.onclick = () => toggleFavorite(s);

  row.append(art, info, play, heart);
  return row;
}

function syncFavoriteUI() {
  const current = songs[currentIndex];
  if (!current) return;
  $("#fpHeartBtn").textContent = data.favorites.includes(current.id) ? "♥" : "♡";
}

function playSong(s) {
  currentIndex = songs.indexOf(s);
  lastTick = 0;
  audio.src = s.url;
  audio.play().catch(() => {});

  $("#miniPlayer").classList.remove("hidden");
  $("#nowTitle").textContent = s.name;
  $("#nowArtist").textContent = getSongArtist(s);
  $("#fpTitle").textContent = s.name;
  $("#fpArtist").textContent = getSongArtist(s);
  $("#fpAlbum").textContent = s.album || t("localLibrary");

  const miniArt = $("#miniArt");
  if (s.cover) {
    miniArt.style.backgroundImage = `url("${s.cover}")`;
    miniArt.textContent = "";
  } else {
    miniArt.style.backgroundImage = "";
    miniArt.textContent = "♫";
  }

  updateHeroArt(s);
  syncFavoriteUI();

  if (!data.plays[s.id]) data.plays[s.id] = 0;
  data.plays[s.id]++;
  data.totalPlays++;
  data.recent = [s.id, ...data.recent.filter(x => x !== s.id)].slice(0, 30);
  save();
  renderAll();
}

function toggleFavorite(s) {
  data.favorites = data.favorites.includes(s.id)
    ? data.favorites.filter(x => x !== s.id)
    : [...data.favorites, s.id];
  save();
  syncFavoriteUI();
  renderAll();
}

function renderStats() {
  const ids = Object.keys(data.plays);
  $("#playCount").textContent = data.totalPlays || 0;
  $("#minutesCount").textContent = Math.floor((data.seconds || 0) / 60);
  $("#uniqueCount").textContent = ids.length;
  $("#favoriteCount").textContent = data.favorites.length;

  const top = $("#topSongs");
  top.innerHTML = "";
  ids.sort((a, b) => data.plays[b] - data.plays[a]).slice(0, 5).forEach(id => {
    const s = songs.find(x => x.id === id);
    if (s) top.append(songElement(s));
  });
  if (!top.children.length) top.textContent = t("emptyStats");
}

function renderAll() {
  renderSongs();
  renderStats();
}

function showModal(title, body) {
  $("#modalContent").innerHTML = `<h2>${title}</h2>${body}`;
  $("#modalBackdrop").classList.add("show");
}

function closeModal() {
  $("#modalBackdrop").classList.remove("show");
}

function initAudioEQ() {
  if (audioCtx || !audio) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();
  mediaSource = audioCtx.createMediaElementSource(audio);

  bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = "lowshelf";
  bassFilter.frequency.value = 180;

  midFilter = audioCtx.createBiquadFilter();
  midFilter.type = "peaking";
  midFilter.frequency.value = 1000;
  midFilter.Q.value = 1;

  trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = "highshelf";
  trebleFilter.frequency.value = 3200;

  mediaSource.connect(bassFilter);
  bassFilter.connect(midFilter);
  midFilter.connect(trebleFilter);
  trebleFilter.connect(audioCtx.destination);
}

function openOptionsModal() {
  const cur = songs[currentIndex];
  showModal(t("optionsTitle"), `
    <button class="modal-option" id="optStop">${t("stopPlayback")}</button>
    <label class="muted" style="display:block;margin-top:10px">${t("speedLabel")}: <span id="spdVal">${audio.playbackRate.toFixed(2)}x</span></label>
    <input id="optSpeed" class="fp-slider" type="range" min="0.75" max="1.5" step="0.05" value="${audio.playbackRate}">

    <p style="margin:14px 0 6px">${t("eqTitle")}</p>
    <label class="muted">${t("bass")}</label>
    <input id="eqBass" class="fp-slider" type="range" min="-10" max="10" step="1" value="${bassFilter ? bassFilter.gain.value : 0}">
    <label class="muted">${t("mid")}</label>
    <input id="eqMid" class="fp-slider" type="range" min="-10" max="10" step="1" value="${midFilter ? midFilter.gain.value : 0}">
    <label class="muted">${t("treble")}</label>
    <input id="eqTreble" class="fp-slider" type="range" min="-10" max="10" step="1" value="${trebleFilter ? trebleFilter.gain.value : 0}">

    ${cur ? `
      <p style="margin:14px 0 6px">${t("editTrackTitle")}</p>
      <input id="editTitle" class="modal-option" value="${cur.name.replace(/"/g, "&quot;")}" placeholder="${t("titlePlaceholder")}">
      <input id="editArtist" class="modal-option" value="${cur.artist.replace(/"/g, "&quot;")}" placeholder="${t("artistPlaceholder")}">
      <button class="primary-btn" id="saveTrackMeta">${t("saveTags")}</button>
    ` : ""}

    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
      <button class="modal-option" id="exportStatsBtn" style="flex:1;margin:0">${t("exportStats")}</button>
      <button class="modal-option" id="resetStatsBtn" style="flex:1;margin:0">${t("resetStats")}</button>
    </div>
  `);

  $("#optStop")?.addEventListener("click", () => {
    audio.pause();
    audio.currentTime = 0;
    closeModal();
  });

  $("#optSpeed")?.addEventListener("input", (e) => {
    audio.playbackRate = Number(e.target.value);
    $("#spdVal").textContent = `${audio.playbackRate.toFixed(2)}x`;
  });

  ["Bass", "Mid", "Treble"].forEach((band) => {
    $(`#eq${band}`)?.addEventListener("input", (e) => {
      initAudioEQ();
      if (audioCtx?.state === "suspended") audioCtx.resume();
      const node = band === "Bass" ? bassFilter : band === "Mid" ? midFilter : trebleFilter;
      if (node) node.gain.value = Number(e.target.value);
    });
  });

  $("#saveTrackMeta")?.addEventListener("click", () => {
    if (!cur) return;
    cur.name = ($("#editTitle").value || cur.name).trim();
    cur.artist = $("#editArtist").value.trim();
    $("#nowTitle").textContent = cur.name;
    $("#nowArtist").textContent = getSongArtist(cur);
    $("#fpTitle").textContent = cur.name;
    $("#fpArtist").textContent = getSongArtist(cur);
    renderAll();
    closeModal();
  });

  $("#exportStatsBtn")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ profile, data }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lyron-${profile.toLowerCase().replace(/\s+/g, "-")}-stats.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#resetStatsBtn")?.addEventListener("click", () => {
    data = createEmptyData();
    save();
    renderAll();
    closeModal();
  });
}

function setSleepTimer(minutes) {
  clearInterval(sleepInterval);
  if (!minutes) {
    sleepEndsAt = 0;
    $("#sleepBadge").classList.add("hidden");
    $("#fpSleepLabel").textContent = t("timerShort");
    return;
  }
  sleepEndsAt = Date.now() + minutes * 60000;
  $("#sleepBadge").classList.remove("hidden");

  const updateTimer = () => {
    const left = Math.max(0, sleepEndsAt - Date.now());
    const mins = Math.ceil(left / 60000);
    $("#sleepBadge").textContent = `${mins}m`;
    $("#fpSleepLabel").textContent = `${mins} min`;
    if (left <= 0) {
      clearInterval(sleepInterval);
      sleepEndsAt = 0;
      audio.pause();
      $("#sleepBadge").classList.add("hidden");
      $("#fpSleepLabel").textContent = t("timerShort");
    }
  };
  updateTimer();
  sleepInterval = setInterval(updateTimer, 5000);
}

function openSleepModal() {
  showModal(t("sleepTitle"), `
    <p>${t("sleepDesc")}</p>
    <button class="modal-option" data-sleep="15">15 ${t("minutesUnit")}</button>
    <button class="modal-option" data-sleep="30">30 ${t("minutesUnit")}</button>
    <button class="modal-option" data-sleep="45">45 ${t("minutesUnit")}</button>
    <button class="modal-option" data-sleep="60">60 ${t("minutesUnit")}</button>
    ${sleepEndsAt ? `<button class="modal-option" data-sleep="0">${t("disableTimer")}</button>` : ""}
  `);
}

function attach3DTilt(stageEl, cardEl, maxTilt = 14) {
  if (!stageEl || !cardEl) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const LERP = 0.15;
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0, rafId = null;

  function animate() {
    currentX += (targetX - currentX) * LERP;
    currentY += (targetY - currentY) * LERP;
    cardEl.style.transform = `rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg)`;

    if (Math.abs(targetX - currentX) >= 0.01 || Math.abs(targetY - currentY) >= 0.01) {
      rafId = requestAnimationFrame(animate);
    } else {
      currentX = targetX;
      currentY = targetY;
      cardEl.style.transform = `rotateX(${currentX}deg) rotateY(${currentY}deg)`;
      rafId = null;
    }
  }

  const startLoop = () => { if (!rafId) rafId = requestAnimationFrame(animate); };

  stageEl.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const rect = stageEl.getBoundingClientRect();
    const relX = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const relY = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
    targetY = relX * (maxTilt * 2);
    targetX = -relY * (maxTilt * 2);
    cardEl.style.setProperty("--gx", `${((relX + 0.5) * 100).toFixed(1)}%`);
    cardEl.style.setProperty("--gy", `${((relY + 0.5) * 100).toFixed(1)}%`);
    stageEl.classList.add("is-tilting");
    startLoop();
  });

  const reset = () => {
    targetX = 0;
    targetY = 0;
    stageEl.classList.remove("is-tilting");
    startLoop();
  };

  stageEl.addEventListener("pointerleave", reset);
  stageEl.addEventListener("pointercancel", reset);
}

function initActionCardGlow() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.querySelectorAll(".action-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--x", `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty("--y", `${(e.clientY - rect.top).toFixed(1)}px`);
      card.classList.add("is-lit");
    });
    const off = () => card.classList.remove("is-lit");
    card.addEventListener("pointerleave", off);
    card.addEventListener("pointercancel", off);
  });
}

$("#menuBtn").onclick = openDrawer;
$("#closeDrawer").onclick = closeDrawer;
$("#scrim").onclick = closeDrawer;

$("#miniOpenFull").onclick = openFullPlayer;
$("#miniArt").onclick = openFullPlayer;
$("#heroArtStage").onclick = () => { if (currentIndex >= 0) openFullPlayer(); };
$("#fpClose").onclick = closeFullPlayer;

$("#profileBtn").onclick = () => showModal(
  t("profileTitle"),
  `<p>${t("profileDesc")}</p>
   <input id="profileInput" class="modal-option" value="${profile.replace(/"/g, "&quot;")}" maxlength="30">
   <button class="primary-btn" id="saveProfile">${t("saveProfile")}</button>`
);

$("#drawer").addEventListener("click", e => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  closeDrawer();
  const a = b.dataset.action;
  if (a === "install") { triggerInstall(); return; }
  if (a === "stats") { navigate("stats"); return; }
  if (a === "sleep") { openSleepModal(); return; }
  if (a === "options") { openOptionsModal(); return; }
  if (a === "appearance") {
    showModal(t("appearance"), `
      <button class="modal-option" data-theme="dark">${t("darkMode")}</button>
      <button class="modal-option" data-theme="light">${t("lightMode")}</button>
      <p style="margin:14px 0 6px">${t("accentLabel")}</p>
      <div class="accent-grid">
        <button class="accent-swatch" data-accent="original"><span class="swatch-dot" style="background:#9b8cff"></span>Original</button>
        <button class="accent-swatch" data-accent="pastel"><span class="swatch-dot" style="background:#ff9ecd"></span>Pastel</button>
        <button class="accent-swatch" data-accent="glowy"><span class="swatch-dot" style="background:#38bdf8"></span>Glowy</button>
        <button class="accent-swatch" data-accent="retro"><span class="swatch-dot" style="background:#f59e0b"></span>Retro</button>
        <button class="accent-swatch" data-accent="forest"><span class="swatch-dot" style="background:#4ade80"></span>Forest</button>
        <button class="accent-swatch" data-accent="crimson"><span class="swatch-dot" style="background:#fb7185"></span>Crimson</button>
      </div>
    `);
  }
  if (a === "language") showModal(t("language"), '<button class="modal-option" data-lang="es">Español</button><button class="modal-option" data-lang="en">English</button>');
  if (a === "premium") showModal(t("premiumTitle"), `<p>${t("premiumDesc")}</p><button class="primary-btn" id="premiumOk">${t("understood")}</button>`);
});

$("#modalContent").addEventListener("click", e => {
  if (e.target.id === "saveProfile") { setProfile($("#profileInput").value); closeModal(); }
  if (e.target.dataset.theme) {
    const isLight = e.target.dataset.theme === "light";
    document.body.classList.toggle("light-theme", isLight);
    closeModal();
  }
  const swatch = e.target.closest("[data-accent]");
  if (swatch) {
    document.body.dataset.accent = swatch.dataset.accent;
    closeModal();
  }
  if (e.target.dataset.sleep !== undefined) {
    setSleepTimer(Number(e.target.dataset.sleep));
    closeModal();
  }
  if (e.target.dataset.lang) {
    applyLanguage(e.target.dataset.lang);
    closeModal();
  }
  if (e.target.id === "premiumOk") closeModal();
});

$("#modalClose").onclick = closeModal;
$("#modalBackdrop").onclick = e => { if (e.target === $("#modalBackdrop")) closeModal(); };

$("#addMusicBtn").onclick = addFiles;
$("#addMusicBtn2").onclick = addFiles;
$("#audioFiles").onchange = async e => {
  const files = [...e.target.files];
  for (const file of files) await addSong(file);
  renderAll();
  navigate("music");
  e.target.value = "";
};

$("#searchInput").oninput = e => { query = e.target.value.toLowerCase(); renderSongs(); };

$("#sortBtn").onclick = () => {
  const order = ["default", "az", "plays"];
  sortMode = order[(order.indexOf(sortMode) + 1) % order.length];
  renderSongs();
};

document.querySelectorAll(".filter").forEach(b => b.onclick = () => {
  filter = b.dataset.filter;
  document.querySelectorAll(".filter").forEach(x => x.classList.toggle("active", x === b));
  renderSongs();
});

document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => navigate(b.dataset.go));
document.querySelectorAll(".tab").forEach(b => b.onclick = () => navigate(b.dataset.page));

function togglePlay() {
  audio.paused ? audio.play().catch(() => {}) : audio.pause();
}

$("#miniPlay").onclick = togglePlay;
$("#fpPlay").onclick = togglePlay;

audio.onplay = () => {
  $("#miniPlay").textContent = "Ⅱ";
  $("#fpPlay").textContent = "Ⅱ";
  renderSongs();
};

audio.onpause = () => {
  $("#miniPlay").textContent = "▶";
  $("#fpPlay").textContent = "▶";
  renderSongs();
};

function step(n) {
  if (!songs.length) return;
  if (shuffle && songs.length > 1) {
    let next;
    do { next = Math.floor(Math.random() * songs.length); } while (next === currentIndex);
    currentIndex = next;
  } else {
    currentIndex = (currentIndex + n + songs.length) % songs.length;
  }
  playSong(songs[currentIndex]);
}

$("#miniPrev").onclick = () => step(-1);
$("#miniNext").onclick = () => step(1);
$("#fpPrev").onclick = () => step(-1);
$("#fpNext").onclick = () => step(1);
$("#fpBack10").onclick = () => { audio.currentTime = Math.max(0, audio.currentTime - 10); };
$("#fpFwd10").onclick = () => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); };

$("#fpShuffleBtn").onclick = () => {
  shuffle = !shuffle;
  $("#fpShuffleBtn").classList.toggle("active", shuffle);
};

$("#fpRepeatBtn").onclick = () => {
  const modes = ["off", "all", "one"];
  repeatMode = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
  const btn = $("#fpRepeatBtn");
  btn.classList.toggle("active", repeatMode !== "off");
  btn.classList.toggle("repeat-one", repeatMode === "one");
};

$("#fpHeartBtn").onclick = () => {
  if (songs[currentIndex]) toggleFavorite(songs[currentIndex]);
};

$("#fpSleepChip").onclick = openSleepModal;

$("#fpQueueBtn").onclick = () => {
  const wrap = document.createElement("div");
  wrap.className = "song-list";
  if (!songs.length) {
    wrap.textContent = t("queueEmpty");
  } else {
    songs.forEach(s => {
      const el = songElement(s);
      el.addEventListener("click", closeModal);
      wrap.append(el);
    });
  }
  showModal(t("queue"), "");
  $("#modalContent").append(wrap);
};

$("#fpVolume").oninput = e => { audio.volume = Number(e.target.value); };

$("#fpSeek").oninput = e => {
  isSeeking = true;
  if (audio.duration) {
    const tSec = (Number(e.target.value) / 100) * audio.duration;
    $("#fpCurrentTime").textContent = formatTime(tSec);
  }
};

$("#fpSeek").onchange = e => {
  if (audio.duration) {
    audio.currentTime = (Number(e.target.value) / 100) * audio.duration;
  }
  isSeeking = false;
};

audio.onloadedmetadata = () => {
  $("#fpDuration").textContent = formatTime(audio.duration);
};

audio.onended = () => {
  if (repeatMode === "one") {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } else if (repeatMode === "all" || shuffle || currentIndex < songs.length - 1) {
    step(1);
  }
};

audio.ontimeupdate = () => {
  if (audio.duration) {
    const pct = (audio.currentTime / audio.duration) * 100;
    $("#miniProgressFill").style.width = `${pct}%`;
    if (!isSeeking) {
      $("#fpSeek").value = pct;
      $("#fpCurrentTime").textContent = formatTime(audio.currentTime);
    }
  }
  if (!audio.paused && audio.currentTime - lastTick >= 1) {
    const elapsed = Math.floor(audio.currentTime - lastTick);
    data.seconds = (data.seconds || 0) + elapsed;
    lastTick += elapsed;
    save();
  }
};

/* INICIALIZACIÓN (SIEMPRE DESDE CERO) */
$("#profileName").textContent = profile;
$("#drawerAvatar").textContent = profile[0].toUpperCase();
$("#profileBtn").textContent = profile[0].toUpperCase();
updateHeroArt(null);
initRightRain();
initLiquidNavBar();
attach3DTilt($("#heroArtStage"), $("#heroArtCard"), 14);
attach3DTilt($("#fpArtStage"), $("#fpArtCard"), 10);
initActionCardGlow();
applyLanguage(lang);
