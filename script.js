const SUPABASE_URL = "https://tdcytmvaipnxjezbhesh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_UOv_gb_sB_2AkPOof-b6JA_yCcXGwRo";
const ADMIN_PASSWORD = "RAMILMAXIMPA4ANI";

const santaClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("login-btn");
const authStatus = document.getElementById("auth-status");

const authCard = document.getElementById("auth-card");
const profileCard = document.getElementById("profile-card");
const participantsCard = document.getElementById("participants-card");
const adminCard = document.getElementById("admin-card");

const santaNameInput = document.getElementById("santa-name");
const santaNameDisplay = document.getElementById("santa-name-display");
const wishlistInput = document.getElementById("wishlist");
const saveProfileBtn = document.getElementById("save-profile-btn");
const createProfileBtn = document.getElementById("create-profile-btn");
const deleteProfileBtn = document.getElementById("delete-profile-btn");
const logoutBtn = document.getElementById("logout-btn");
const profileStatus = document.getElementById("profile-status");

let hasProfile = false;

const participantsList = document.getElementById("participants");
const participantsCount = document.getElementById("participants-count");

const adminLoginBlock = document.getElementById("admin-login-block");
const adminPanel = document.getElementById("admin-panel");
const adminPassword = document.getElementById("admin-password");
const adminLoginBtn = document.getElementById("admin-login-btn");

const refreshBtn = document.getElementById("refresh-btn");
const drawBtn = document.getElementById("draw-btn");
const jsonBtn = document.getElementById("json-btn");
const excelBtn = document.getElementById("excel-btn");

const resultBlock = document.getElementById("result-block");
const resultBox = document.getElementById("result");

let currentUser = null;
let participants = [];
let currentAssignments = [];
let isAdmin = false;

async function init() {
  try {
    const { data, error } = await santaClient.auth.getSession();

    if (error) {
      console.error(error);
    }

    currentUser = data.session?.user || null;

    if (currentUser) {
      await showLoggedInState();
    } else {
      showAuthState();
    }
  } catch (error) {
    console.error(error);
    showAuthState();
  }
}

function showAuthState() {
  authCard.classList.remove("hidden");
  profileCard.classList.add("hidden");
  participantsCard.classList.add("hidden");
  adminCard.classList.add("hidden");
}

async function showLoggedInState() {
  authCard.classList.add("hidden");
  profileCard.classList.remove("hidden");
  participantsCard.classList.remove("hidden");
  adminCard.classList.remove("hidden");

  await loadMyProfile();
  await loadParticipants();
}

async function signIn() {
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    authStatus.textContent = "Введи логин и пароль.";
    return;
  }

  loginBtn.disabled = true;
  authStatus.textContent = "Входим...";

  try {
    const { data, error } = await santaClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) {
      console.error(error);
      authStatus.textContent = "Неверный логин или пароль.";
      return;
    }

    currentUser = data.user;
    authStatus.textContent = "";
    passwordInput.value = "";
    await showLoggedInState();
  } catch (error) {
    console.error(error);
    authStatus.textContent = "Ошибка входа. Проверь интернет.";
  } finally {
    loginBtn.disabled = false;
  }
}

async function loadMyProfile() {
  try {
    const { data, error } = await santaClient
      .from("participants")
      .select("*")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return;
    }

    const savedNameKey = "santa_name_" + currentUser.id;
    const meta = currentUser?.user_metadata || {};
    const metaName =
      [meta.first_name, meta.last_name].filter(Boolean).join(" ").trim() ||
      meta.santa_name ||
      meta.full_name ||
      meta.name ||
      "";

    if (data) {
      hasProfile = true;

      const name =
        data.santa_name ||
        [data.first_name, data.last_name].filter(Boolean).join(" ").trim() ||
        metaName;

      if (name) {
        localStorage.setItem(savedNameKey, name);
      }

      santaNameInput.value = name;
      santaNameDisplay.textContent = name || "Имя не задано";
      wishlistInput.value = data.wishlist || "";

      createProfileBtn.classList.add("hidden");
      saveProfileBtn.classList.remove("hidden");
      deleteProfileBtn.classList.remove("hidden");

      profileStatus.textContent = "Твоя заявка создана. Можешь изменить или удалить её.";
    } else {
      hasProfile = false;

      const cachedName = localStorage.getItem(savedNameKey) || metaName || "";
      santaNameInput.value = cachedName;
      santaNameDisplay.textContent = cachedName || "Имя не задано";
      wishlistInput.value = "";

      createProfileBtn.classList.remove("hidden");
      saveProfileBtn.classList.add("hidden");
      deleteProfileBtn.classList.add("hidden");

      profileStatus.textContent = "У тебя пока нет заявки. Создай одну.";
    }
  } catch (error) {
    console.error(error);
  }
}

async function saveProfile() {
  const santaName = santaNameInput.value.trim();
  const wishlist = wishlistInput.value.trim();

  if (!santaName) {
    profileStatus.textContent = "Имя не найдено. Проверь регистрацию в боте.";
    return;
  }

  saveProfileBtn.disabled = true;
  createProfileBtn.disabled = true;
  profileStatus.textContent = "Сохраняем...";

  try {
    if (hasProfile) {
      const { error } = await santaClient
        .from("participants")
        .update({
          santa_name: santaName,
          wishlist: wishlist
        })
        .eq("user_id", currentUser.id);

      if (error) {
        console.error(error);
        profileStatus.textContent = "Ошибка сохранения: " + error.message;
        return;
      }

      profileStatus.textContent = "Изменения сохранены 🎄";
    } else {
      const { error } = await santaClient
        .from("participants")
        .insert({
          user_id: currentUser.id,
          santa_name: santaName,
          wishlist: wishlist
        });

      if (error) {
        console.error(error);
        profileStatus.textContent = "Ошибка создания заявки: " + error.message;
        return;
      }

      profileStatus.textContent = "Заявка создана 🎄";
    }

    localStorage.setItem("santa_name_" + currentUser.id, santaName);
    hasProfile = true;

    createProfileBtn.classList.add("hidden");
    saveProfileBtn.classList.remove("hidden");
    deleteProfileBtn.classList.remove("hidden");

    await loadParticipants();
  } catch (error) {
    console.error(error);
    profileStatus.textContent = "Ошибка сохранения. Проверь интернет.";
  } finally {
    saveProfileBtn.disabled = false;
    createProfileBtn.disabled = false;
  }
}

async function deleteProfile() {
  const confirmed = confirm("Удалить свою заявку? Потом можно будет создать новую.");

  if (!confirmed) {
    return;
  }

  deleteProfileBtn.disabled = true;
  profileStatus.textContent = "Удаляем заявку...";

  try {
    const { error } = await santaClient
      .from("participants")
      .delete()
      .eq("user_id", currentUser.id);

    if (error) {
      console.error(error);
      profileStatus.textContent = "Ошибка удаления: " + error.message;
      return;
    }

    hasProfile = false;
    wishlistInput.value = "";

    createProfileBtn.classList.remove("hidden");
    saveProfileBtn.classList.add("hidden");
    deleteProfileBtn.classList.add("hidden");

    profileStatus.textContent = "Заявка удалена. Теперь можешь создать новую.";

    await loadParticipants();
  } catch (error) {
    console.error(error);
    profileStatus.textContent = "Ошибка удаления. Проверь интернет.";
  } finally {
    deleteProfileBtn.disabled = false;
  }
}

async function loadParticipants() {
  try {
    const { data, error } = await santaClient
      .from("participants")
      .select("id, user_id, santa_name, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      return;
    }

    participants = data || [];
    renderParticipants();
  } catch (error) {
    console.error(error);
  }
}

function renderParticipants() {
  participantsList.innerHTML = "";
  participantsCount.textContent = participants.length;

  if (participants.length === 0) {
    participantsList.innerHTML = `
      <li><span class="wish">Пока никого нет. Будь первым 🎅</span></li>
    `;
    return;
  }

  const myWish = wishlistInput.value.trim();

  participants.forEach(function (user) {
    const li = document.createElement("li");
    const isMe = currentUser && user.user_id === currentUser.id;

    li.innerHTML = `
      <div>
        <div class="name">${escapeHtml(user.santa_name)}${isMe ? " (ты)" : ""}</div>
        ${isMe && myWish ? `<div class="my-wish-in-list">Твоё пожелание: ${escapeHtml(myWish)}</div>` : ""}
      </div>
    `;

    participantsList.appendChild(li);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function logout() {
  try {
    await santaClient.auth.signOut();
  } catch (error) {
    console.error(error);
  }

  currentUser = null;
  isAdmin = false;
  currentAssignments = [];

  santaNameInput.value = "";
  santaNameDisplay.textContent = "—";
  wishlistInput.value = "";
  resultBlock.classList.add("hidden");
  resultBox.innerHTML = "";

  adminLoginBlock.classList.remove("hidden");
  adminPanel.classList.add("hidden");

  showAuthState();
}

function adminLogin() {
  if (adminPassword.value === ADMIN_PASSWORD) {
    isAdmin = true;
    adminLoginBlock.classList.add("hidden");
    adminPanel.classList.remove("hidden");
    adminPassword.value = "";
  } else {
    adminPassword.value = "";
    alert("Неверный админ-пароль.");
  }
}

function shuffle(array) {
  const copy = [...array];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }

  return copy;
}

async function draw() {
  if (participants.length < 2) {
    alert("Нужно минимум 2 участника.");
    return;
  }

  let fullParticipants = [];

  try {
    const { data, error } = await santaClient
      .from("participants")
      .select("id, user_id, santa_name, wishlist")
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      alert("Не удалось загрузить участников.");
      return;
    }

    fullParticipants = data || [];
  } catch (error) {
    console.error(error);
    alert("Не удалось загрузить участников.");
    return;
  }

  if (fullParticipants.length < 2) {
    alert("Нужно минимум 2 участника.");
    return;
  }

  let assignments = null;

  for (let attempt = 0; attempt < 2000; attempt++) {
    const shuffled = shuffle(fullParticipants);

    const test = shuffled.map(function (giver, index) {
      const receiver = shuffled[(index + 1) % shuffled.length];

      return {
        giver_name: giver.santa_name,
        receiver_name: receiver.santa_name,
        wishlist: receiver.wishlist || ""
      };
    });

    const isValid = test.every(function (item) {
      return item.giver_name !== item.receiver_name;
    });

    if (isValid) {
      assignments = test;
      break;
    }
  }

  if (!assignments) {
    alert("Не удалось провести жеребьёвку.");
    return;
  }

  currentAssignments = assignments;
  renderResult();
}

function renderResult() {
  resultBox.innerHTML = "";
  resultBlock.classList.remove("hidden");

  currentAssignments.forEach(function (item) {
    const div = document.createElement("div");
    div.className = "result-row";

    div.innerHTML = `
      <div>
        <strong>${escapeHtml(item.giver_name)}</strong>
        дарит
        <strong>${escapeHtml(item.receiver_name)}</strong>
      </div>
      <div class="wish">${escapeHtml(item.wishlist || "Пожеланий нет")}</div>
    `;

    resultBox.appendChild(div);
  });
}

function downloadJson() {
  if (currentAssignments.length === 0) {
    alert("Сначала проведи жеребьёвку.");
    return;
  }

  const data = {
    generated_at: new Date().toISOString(),
    participants_count: participants.length,
    assignments: currentAssignments
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "secret-santa-result.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

function downloadExcel() {
  if (currentAssignments.length === 0) {
    alert("Сначала проведи жеребьёвку.");
    return;
  }

  const rows = currentAssignments.map(function (item) {
    return {
      "Кто дарит": item.giver_name,
      "Кому дарит": item.receiver_name,
      "Пожелания получателя": item.wishlist
    };
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(book, sheet, "Жеребьёвка");
  XLSX.writeFile(book, "secret-santa-result.xlsx");
}

loginBtn.addEventListener("click", signIn);

emailInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    signIn();
  }
});

passwordInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    signIn();
  }
});

saveProfileBtn.addEventListener("click", saveProfile);
createProfileBtn.addEventListener("click", saveProfile);
deleteProfileBtn.addEventListener("click", deleteProfile);
logoutBtn.addEventListener("click", logout);

adminLoginBtn.addEventListener("click", adminLogin);

adminPassword.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    adminLogin();
  }
});

refreshBtn.addEventListener("click", loadParticipants);
drawBtn.addEventListener("click", draw);
jsonBtn.addEventListener("click", downloadJson);
excelBtn.addEventListener("click", downloadExcel);

init();

// ---------- Музыкальный плеер ----------

const musicPlayer = document.getElementById("music-player");
const musicAudio = new Audio();

const musicVisualizer = document.getElementById("music-visualizer");
const visualizerContext = musicVisualizer.getContext("2d");

function resizeVisualizer() {
  musicVisualizer.width = window.innerWidth;
  musicVisualizer.height = Math.floor(window.innerHeight * 0.125);
}

window.addEventListener("resize", resizeVisualizer);
resizeVisualizer();

let visualizerAnimation = null;

const musicPlayBtn = document.getElementById("music-play");
const musicPlayIcon = document.getElementById("music-play-icon");
const musicPrevBtn = document.getElementById("music-prev");
const musicNextBtn = document.getElementById("music-next");
const musicTitle = document.getElementById("music-title");
const musicProgress = document.getElementById("music-progress");
const musicProgressFill = document.getElementById("music-progress-fill");
const musicCurrentTime = document.getElementById("music-current");
const musicDurationTime = document.getElementById("music-duration");
const musicCover = document.getElementById("music-cover");
const musicVolume = document.getElementById("music-volume");

const MUSIC_TITLES = {
  "m1": "ROLE MODEL — Sally, When The Wine Runs Out",
  "m2": "sombr — undressed",
  "m3": "Lola Young — Messy",
  "m4": "Olivia Dean — Man I Need",
  "m5": "Sun Room — Sol Del Sur",
  "m6": "ROLE MODEL — Look At That Woman",
  "m7": "Olivia Dean — Ok Love You Bye",
  "m8": "Royal Oss — Sofa King Bala",
  "m9": "Brigade — Sideways",
  "m10": "Steve Lacy — oh yeah?",
  "m11": "Temper City — Self Aware",
  "m12": "Empire Of The Sun — We Are The People",
  "m13": "Steve Lacy — Bad Habit",
  "m14": "bôa — Dvret",
  "m15": "d4vd — Here With Me",
  "m16": "Hotel Ugly — Shut up My Mom's Calling",
  "m17": "Dj — End of Beginning",
  "m18": "Hozier — Too Sweet",
  "m19": "Frank Ocean — Ivy",
  "m20": "Rayven Lesae — Love Me Not",
  "m21": "Billie Eilish — WILDFLOWER",
  "m22": "She & Him — I Thought I Saw Your Face Today",
  "m23": "Empire Of The Sun — Walking On A Dream",
  "m24": "The Cure — Boys Don't Cry",
  "m25": "The American Dawn — Her",
  "m26": "Imogen Heap — Headlock - 20th Anniversary Remaster",
  "m27": "Beach Weather — Sex, Drugs, Etc.",
  "m28": "Frank Ocean — White Ferrari"
};

const MUSIC_TRACK_COUNT = 28;

let musicTracks = [];
let currentTrackIndex = 0;
let isMusicPlaying = false;

function formatMusicTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return minutes + ":" + String(remainingSeconds).padStart(2, "0");
}

function loadMusicTracks() {
  musicTracks = [];

  for (let i = 1; i <= MUSIC_TRACK_COUNT; i++) {
    musicTracks.push("music/m" + i + ".mp3");
  }

  shuffleMusicTracks();
  loadTrack(0);
}

function shuffleMusicTracks() {
  for (let i = musicTracks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = musicTracks[i];
    musicTracks[i] = musicTracks[j];
    musicTracks[j] = temp;
  }
}

function loadTrack(index) {
  if (musicTracks.length === 0) {
    return;
  }

  currentTrackIndex = (index + musicTracks.length) % musicTracks.length;

  const trackPath = musicTracks[currentTrackIndex];
  const fileName = trackPath.split("/").pop();
  const trackKey = fileName
    .replace(/\.[^/.]+$/, "")
    .trim()
    .toLowerCase();

  const trackName = MUSIC_TITLES[trackKey] || trackKey;
  const coverPath = "music/" + trackKey + ".png";

  musicAudio.src = trackPath;
  musicTitle.textContent = trackName;
  musicCover.src = coverPath;

  musicCover.onerror = function () {
    musicCover.src = "";
    musicCover.classList.add("music-cover-empty");
  };

  musicCover.onload = function () {
    musicCover.classList.remove("music-cover-empty");
  };

  musicProgressFill.style.width = "0%";
  musicCurrentTime.textContent = "0:00";
  musicDurationTime.textContent = "0:00";

  if (isMusicPlaying) {
    playMusic();
  }
}

function playMusic() {
  musicAudio.muted = false;

  const playPromise = musicAudio.play();

  if (playPromise) {
    playPromise.then(function () {
      isMusicPlaying = true;
      musicPlayIcon.textContent = "⏸";
      startVisualizer();
    }).catch(function (error) {
      console.error(error);

      isMusicPlaying = false;
      musicPlayIcon.textContent = "▶";
    });
  }
}

function startVisualizer() {
  if (visualizerAnimation) {
    return;
  }

  function draw() {
    visualizerAnimation = requestAnimationFrame(draw);
    drawVisualizer();
  }

  draw();
}

const VIS_BARS = 64;
const visHeights = new Array(VIS_BARS).fill(0);
const visTargets = new Array(VIS_BARS).fill(0);
let lastBeatTime = 0;

function drawVisualizer() {
  const width = musicVisualizer.width;
  const height = musicVisualizer.height;

  visualizerContext.clearRect(0, 0, width, height);

  const now = Date.now();
  const gap = width < 600 ? 2 : 4;
  const barWidth = Math.max(2, (width - gap * VIS_BARS) / VIS_BARS);
  const center = (VIS_BARS - 1) / 2;

  if (now - lastBeatTime > 120) {
    lastBeatTime = now;
    for (let i = 0; i < VIS_BARS; i++) {
      const distFromCenter = Math.abs(i - center) / center;
      const edgeBoost = 0.28 + 0.72 * Math.pow(distFromCenter, 1.35);

      const randomHit = Math.random() > 0.3 ? Math.random() : Math.random() * 0.35;
      visTargets[i] = randomHit * edgeBoost * height * 0.92;
    }
  }

  const gradient = visualizerContext.createLinearGradient(0, height, 0, 0);
  gradient.addColorStop(0, "rgba(125, 211, 252, 0.35)");
  gradient.addColorStop(0.6, "rgba(224, 242, 254, 0.8)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0.98)");

  visualizerContext.fillStyle = gradient;

  for (let i = 0; i < VIS_BARS; i++) {
    if (visHeights[i] < visTargets[i]) {
      visHeights[i] += (visTargets[i] - visHeights[i]) * 0.35;
    } else {
      visHeights[i] += (visTargets[i] - visHeights[i]) * 0.12;
    }

    const barHeight = Math.max(3, visHeights[i]);
    const x = i * (barWidth + gap) + gap / 2;
    const y = height - barHeight;
    const radius = Math.min(barWidth / 2, 3);

    visualizerContext.beginPath();
    visualizerContext.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]);
    visualizerContext.fill();
  }
}

function pauseMusic() {
  musicAudio.pause();
  isMusicPlaying = false;
  musicPlayIcon.textContent = "▶";

  if (visualizerAnimation) {
    cancelAnimationFrame(visualizerAnimation);
    visualizerAnimation = null;
  }
}

function toggleMusic() {
  if (musicTracks.length === 0) {
    return;
  }

  if (isMusicPlaying) {
    pauseMusic();
  } else {
    playMusic();
  }
}

function nextTrack() {
  loadTrack(currentTrackIndex + 1);
}

function previousTrack() {
  if (musicAudio.currentTime > 3) {
    musicAudio.currentTime = 0;
    return;
  }

  loadTrack(currentTrackIndex - 1);
}

musicPlayBtn.addEventListener("click", toggleMusic);
musicNextBtn.addEventListener("click", nextTrack);
musicPrevBtn.addEventListener("click", previousTrack);

musicAudio.addEventListener("ended", nextTrack);

musicAudio.addEventListener("timeupdate", function () {
  if (!Number.isFinite(musicAudio.duration) || musicAudio.duration === 0) {
    return;
  }

  const progress = (musicAudio.currentTime / musicAudio.duration) * 100;

  musicProgressFill.style.width = progress + "%";
  musicCurrentTime.textContent = formatMusicTime(musicAudio.currentTime);
  musicDurationTime.textContent = formatMusicTime(musicAudio.duration);
});

musicAudio.addEventListener("loadedmetadata", function () {
  musicDurationTime.textContent = formatMusicTime(musicAudio.duration);
});

musicProgress.addEventListener("click", function (event) {
  if (!Number.isFinite(musicAudio.duration) || musicAudio.duration === 0) {
    return;
  }

  const rect = musicProgress.getBoundingClientRect();
  const clickPosition = (event.clientX - rect.left) / rect.width;

  musicAudio.currentTime = clickPosition * musicAudio.duration;
});

musicVolume.addEventListener("input", function () {
  musicAudio.volume = Number(musicVolume.value);
  musicAudio.muted = false;
});

const START_MUSIC_VOLUME = 0.4;

musicAudio.volume = START_MUSIC_VOLUME;
musicVolume.value = START_MUSIC_VOLUME;

function tryStartMusicAfterInteraction() {
  musicAudio.muted = false;

  if (!isMusicPlaying) {
    playMusic();
  }
}

document.addEventListener("click", tryStartMusicAfterInteraction, { once: true });
document.addEventListener("keydown", tryStartMusicAfterInteraction, { once: true });
document.addEventListener("touchstart", tryStartMusicAfterInteraction, { once: true });

loadMusicTracks();