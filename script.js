console.log("JavaScript Pertemuan 9 aktif");

// --- Bagian Pertemuan 8: CRUD Registrasi & localStorage ---
const STORAGE_KEY = "techstarter.registrations.v1";
const maxSeats = 40;

const registrationForm = document.querySelector("#registrationForm");
const participantNameInput = document.querySelector("#participantName");
const seatRequestInput = document.querySelector("#seatRequest");
const seatMessage = document.querySelector("#seatMessage");
const registrationList = document.querySelector("#registrationList");
const registrationSummary = document.querySelector("#registrationSummary");

const quickSeatForm = document.querySelector("#seatForm");
const quickSeatInput = document.querySelector("#quickSeatInput");
const quickSeatMessage = document.querySelector("#quickSeatMessage");

let editingId = null;

function setStatus(message, type) {
  if (!seatMessage) return;
  seatMessage.textContent = message;
  seatMessage.classList.remove("neutral", "success", "error");
  seatMessage.classList.add(type);
}

function loadRegistrations() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Data localStorage tidak valid:", error);
    return [];
  }
}

function saveRegistrations() {
  const json = JSON.stringify(registrations);
  localStorage.setItem(STORAGE_KEY, json);
}

let registrations = loadRegistrations();

function getUsedSeats(excludeId = null) {
  return registrations.reduce((total, item) => {
    if (excludeId !== null && item.id === excludeId) {
      return total;
    }
    return total + Number(item.seats || 0);
  }, 0);
}

function startEdit(item) {
  editingId = item.id;
  participantNameInput.value = item.name;
  seatRequestInput.value = item.seats;
  participantNameInput.focus();
  setStatus(`Mode edit aktif untuk "${item.name}". Ubah data lalu tekan Simpan Registrasi.`, "neutral");
}

function deleteRegistration(id) {
  registrations = registrations.filter((item) => item.id !== id);
  if (editingId === id) {
    editingId = null;
    registrationForm.reset();
  }
  saveRegistrations();
  renderRegistrations();
  setStatus("Registrasi dihapus.", "success");
}

function renderRegistrations() {
  if (!registrationList || !registrationSummary) return;
  registrationList.replaceChildren();

  for (const item of registrations) {
    const li = document.createElement("li");

    const textSpan = document.createElement("span");
    textSpan.textContent = `${item.name} : ${item.seats} kursi`;

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "item-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-edit";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", function () {
      startEdit(item);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn-delete";
    deleteButton.textContent = "Hapus";
    deleteButton.addEventListener("click", function () {
      deleteRegistration(item.id);
    });

    actionsDiv.append(editButton, deleteButton);
    li.append(textSpan, actionsDiv);
    registrationList.append(li);
  }

  const used = getUsedSeats();
  const remaining = maxSeats - used;
  registrationSummary.textContent = `${registrations.length} registrasi · ${used}/${maxSeats} kursi terpakai · Sisa ${remaining} kursi`;
}

if (registrationForm) {
  registrationForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = participantNameInput.value.trim();
    const seats = Number(seatRequestInput.value);

    if (name.length < 2) {
      setStatus("Nama minimal 2 karakter.", "error");
      return;
    }

    if (!Number.isInteger(seats) || seats <= 0) {
      setStatus("Jumlah kursi harus bilangan bulat positif.", "error");
      return;
    }

    const usedWithoutCurrent = getUsedSeats(editingId);
    if (usedWithoutCurrent + seats > maxSeats) {
      setStatus(`Kursi tidak mencukupi. Maksimal tersedia ${maxSeats - usedWithoutCurrent} kursi.`, "error");
      return;
    }

    if (editingId === null) {
      registrations.push({
        id: Date.now(),
        name,
        seats
      });
      setStatus("Registrasi ditambahkan.", "success");
    } else {
      const index = registrations.findIndex((item) => item.id === editingId);
      if (index !== -1) {
        registrations[index] = {
          ...registrations[index],
          name,
          seats
        };
      }
      editingId = null;
      setStatus("Registrasi diperbarui.", "success");
    }

    saveRegistrations();
    renderRegistrations();
    registrationForm.reset();
  });
}

if (participantNameInput) {
  participantNameInput.addEventListener("input", function () {
    if (editingId === null) {
      setStatus("Nilai berubah. Tekan Simpan Registrasi untuk menyimpan.", "neutral");
    }
  });
}

if (seatRequestInput) {
  seatRequestInput.addEventListener("input", function () {
    if (editingId === null) {
      setStatus("Nilai berubah. Tekan Simpan Registrasi untuk menyimpan.", "neutral");
    }
  });
}

if (quickSeatForm && quickSeatInput && quickSeatMessage) {
  quickSeatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const requested = Number(quickSeatInput.value);
    const remaining = maxSeats - getUsedSeats();

    quickSeatMessage.classList.remove("neutral", "success", "error");
    if (!Number.isInteger(requested) || requested <= 0) {
      quickSeatMessage.textContent = "Masukkan jumlah kursi bulat lebih dari 0.";
      quickSeatMessage.classList.add("error");
      return;
    }

    if (requested <= remaining) {
      quickSeatMessage.textContent = `Tersedia. Masih ada ${remaining} kursi.`;
      quickSeatMessage.classList.add("success");
    } else {
      quickSeatMessage.textContent = `Tidak cukup. Sisa kursi hanya ${remaining}.`;
      quickSeatMessage.classList.add("error");
    }
  });
}

renderRegistrations();

// --- Bagian Pertemuan 9: Fetch API, JSON Response, Async/Await & UI State ---
const MENTOR_API_URL = "https://jsonplaceholder.typicode.com/users?_limit=5";

const mentorStatus = document.querySelector("#mentorStatus");
const mentorList = document.querySelector("#mentorList");
const reloadMentorsButton = document.querySelector("#reloadMentors");

function renderMentors(users) {
  if (!mentorList) return;
  mentorList.replaceChildren();

  users.forEach((user) => {
    const card = document.createElement("article");
    card.className = "mentor-card";

    const name = document.createElement("h3");
    name.textContent = user.name;

    const company = document.createElement("p");
    company.textContent = `Company: ${user.company && user.company.name ? user.company.name : "-"}`;

    const email = document.createElement("p");
    email.textContent = `Email: ${user.email}`;

    card.append(name, company, email);
    mentorList.append(card);
  });
}

async function loadMentors() {
  if (!mentorStatus || !mentorList) return;

  mentorStatus.textContent = "Memuat data mentor...";
  mentorStatus.className = "status neutral";
  mentorList.replaceChildren();

  try {
    const response = await fetch(MENTOR_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const users = await response.json();
    if (!Array.isArray(users) || users.length === 0) {
      mentorStatus.textContent = "Belum ada mentor untuk ditampilkan.";
      mentorStatus.className = "status neutral";
      return;
    }

    renderMentors(users);
    mentorStatus.textContent = `${users.length} mentor berhasil dimuat.`;
    mentorStatus.className = "status status-success";
  } catch (error) {
    console.error("Gagal memuat mentor:", error);
    mentorStatus.textContent = "Data mentor gagal dimuat. Periksa jaringan lalu coba lagi.";
    mentorStatus.className = "status status-error";
  }
}

if (reloadMentorsButton) {
  reloadMentorsButton.addEventListener("click", loadMentors);
}

loadMentors();