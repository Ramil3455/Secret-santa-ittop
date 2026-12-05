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

    if (data) {
      hasProfile = true;

      santaNameInput.value = data.santa_name || "";
      santaNameInput.readOnly = true;

      const { data: wishData, error: wishError } = await santaClient
        .from("wishes")
        .select("wishlist")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (wishError) {
        console.error(wishError);
        wishlistInput.value = "";
      } else {
        wishlistInput.value = wishData?.wishlist || "";
      }

      createProfileBtn.classList.add("hidden");
      saveProfileBtn.classList.remove("hidden");
      deleteProfileBtn.classList.remove("hidden");

      profileStatus.textContent = "Твоя заявка создана. Можешь изменить пожелание или удалить заявку.";
    } else {
      hasProfile = false;

      santaNameInput.value = "";
      santaNameInput.readOnly = true;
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
    profileStatus.textContent = "Имя не заполнено. Зайди в Telegram-бота.";
    return;
  }

  saveProfileBtn.disabled = true;
  profileStatus.textContent = "Сохраняем...";

  try {
    if (hasProfile) {
      const { error: wishError } = await santaClient
        .from("wishes")
        .upsert({
          user_id: currentUser.id,
          wishlist: wishlist
        });

      if (wishError) {
        console.error(wishError);
        profileStatus.textContent = "Ошибка сохранения: " + wishError.message;
        return;
      }

      profileStatus.textContent = "Пожелание сохранено 🎄";
    } else {
      const { error } = await santaClient
        .from("participants")
        .insert({
          user_id: currentUser.id,
          santa_name: santaName
        });

      if (error) {
        console.error(error);
        profileStatus.textContent = "Ошибка создания заявки: " + error.message;
        return;
      }

      const { error: wishError } = await santaClient
        .from("wishes")
        .insert({
          user_id: currentUser.id,
          wishlist: wishlist
        });

      if (wishError) {
        console.error(wishError);
        profileStatus.textContent = "Ошибка сохранения пожелания: " + wishError.message;
        return;
      }

      profileStatus.textContent = "Заявка создана 🎄";
    }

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
    const { error: wishError } = await santaClient
      .from("wishes")
      .delete()
      .eq("user_id", currentUser.id);

    if (wishError) {
      console.error(wishError);
      profileStatus.textContent = "Ошибка удаления пожелания: " + wishError.message;
      return;
    }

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
    santaNameInput.value = "";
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

    const baseParticipants = data || [];

    const { data: myWish, error: wishError } = await santaClient
      .from("wishes")
      .select("wishlist")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (wishError) {
      console.error(wishError);
    }

    participants = baseParticipants.map(function (user) {
      if (user.user_id === currentUser.id) {
        return {
          ...user,
          wishlist: myWish?.wishlist || ""
        };
      }

      return {
        ...user,
        wishlist: ""
      };
    });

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

  participants.forEach(function (user) {
    const li = document.createElement("li");

    const isMine = user.user_id === currentUser.id;

    li.innerHTML = `
      <div>
        <div class="name">${escapeHtml(user.santa_name)}</div>
        ${isMine ? `<div class="wish">${escapeHtml(user.wishlist || "Пожеланий нет")}</div>` : ""}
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
      .rpc("get_all_wishes", {
        admin_password: ADMIN_PASSWORD
      });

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
let audioContext = null;
let analyser = null;
let frequencyData = null;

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

  setupVisualizer();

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

function setupVisualizer() {
  if (audioContext) {
    return;
  }

  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaElementSource(musicAudio);

    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;

    frequencyData = new Uint8Array(analyser.frequencyBinCount);

    source.connect(analyser);
    analyser.connect(audioContext.destination);
  } catch (error) {
    console.error(error);
  }
}

function startVisualizer() {
  if (!analyser || visualizerAnimation) {
    return;
  }

  function draw() {
    visualizerAnimation = requestAnimationFrame(draw);

    analyser.getByteFrequencyData(frequencyData);
    drawVisualizer();
  }

  draw();
}

function drawVisualizer() {
  const width = musicVisualizer.width;
  const height = musicVisualizer.height;

  visualizerContext.clearRect(0, 0, width, height);

  const bars = 64;
  const barWidth = width / bars;
  const step = Math.floor(frequencyData.length / bars);

  for (let i = 0; i < bars; i++) {
    const value = frequencyData[i * step] / 255;
    const barHeight = value * height;

    const x = i * barWidth;
    const y = height - barHeight;

    visualizerContext.fillStyle = "rgba(255, 255, 255, 0.55)";
    visualizerContext.fillRect(x, y, barWidth - 2, barHeight);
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