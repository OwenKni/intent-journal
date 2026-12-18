const SUPABASE_URL = "https://vdsicwzcjxztehamcksw.supabase.co";
const SUPABASE_KEY = "sb_publishable_oCGszKg2JBH3X2TXdRAagg_WHpGYe59";
const PASSWORD = "lockinamonthrn";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const lockScreen = document.getElementById("lockScreen");
const app = document.getElementById("app");
const password = document.getElementById("password");
const unlockBtn = document.getElementById("unlockBtn");
const lockMessage = document.getElementById("lockMessage");

const saveBtn = document.getElementById("saveBtn");
const saveMessage = document.getElementById("saveMessage");
const viewDate = document.getElementById("viewDate");
const viewBtn = document.getElementById("viewBtn");
const viewMessage = document.getElementById("viewMessage");

const weight = document.getElementById("weight");
const waist = document.getElementById("waist");
const saveMeasurementsBtn = document.getElementById("saveMeasurementsBtn");
const measurementMessage = document.getElementById("measurementMessage");

const latestWeight = document.getElementById("latestWeight");
const latestWaist = document.getElementById("latestWaist");
const latestDate = document.getElementById("latestDate");
const weeklyEntries = document.getElementById("weeklyEntries");

unlockBtn.addEventListener("click", unlock);

password.addEventListener("keydown", (event) => {
  if (event.key === "Enter") unlock();
});

saveBtn.addEventListener("click", saveGoals);
viewBtn.addEventListener("click", viewGoals);
saveMeasurementsBtn.addEventListener("click", saveMeasurements);

function unlock() {
  if (password.value !== PASSWORD) {
    lockMessage.textContent = "Incorrect password.";
    password.value = "";
    return;
  }

  lockScreen.hidden = true;
  app.hidden = false;

  loadMeasurements();
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDayRange(dateString) {
  const start = new Date(`${dateString}T00:00:00`);
  const end = new Date(start);

  end.setDate(end.getDate() + 1);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

async function saveGoals() {
  const goals = [...document.querySelectorAll(".goal")].map((input) =>
    input.value.trim(),
  );

  if (goals.some((goal) => !goal)) {
    saveMessage.textContent = "Please fill in all 10 goals.";
    return;
  }

  saveBtn.disabled = true;
  saveMessage.textContent = "Saving...";

  const savedAt = new Date();

  const { error } = await db.from("daily_goal_submissions").insert({
    goals,
    saved_at: savedAt.toISOString(),
  });

  saveBtn.disabled = false;

  if (error) {
    console.error(error);
    saveMessage.textContent = "Unable to save. Please try again.";
    return;
  }

  saveMessage.textContent = "Saved successfully — " + savedAt.toLocaleString();
}

async function viewGoals() {
  const selectedDate = viewDate.value;

  if (!selectedDate) {
    viewMessage.textContent = "Please select a date.";
    return;
  }

  const today = localDateString(new Date());

  viewBtn.disabled = true;
  viewMessage.textContent = "Loading...";

  // Require today's goals to be saved before viewing past goals.
  if (selectedDate < today) {
    const todayRange = getDayRange(today);

    const { data: todayEntry, error: todayError } = await db
      .from("daily_goal_submissions")
      .select("id")
      .gte("saved_at", todayRange.start)
      .lt("saved_at", todayRange.end)
      .limit(1)
      .maybeSingle();

    if (todayError) {
      console.error(todayError);
      viewBtn.disabled = false;
      viewMessage.textContent = "You have not saved today's goals yet.";
      return;
    }

    if (!todayEntry) {
      viewBtn.disabled = false;
      viewMessage.textContent =
        "Save today's 10 goals first before viewing past goals.";
      return;
    }
  }

  const range = getDayRange(selectedDate);

  const { data, error } = await db
    .from("daily_goal_submissions")
    .select("goals, saved_at")
    .gte("saved_at", range.start)
    .lt("saved_at", range.end)
    .order("saved_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  viewBtn.disabled = false;

  if (error) {
    console.error(error);
    viewMessage.textContent = "Unable to load goals.";
    return;
  }

  if (!data) {
    viewMessage.textContent = "No saved goals for this date.";
    return;
  }

  document.querySelectorAll(".goal").forEach((input, index) => {
    input.value = data.goals[index] || "";
  });

  viewMessage.textContent =
    "Saved at " + new Date(data.saved_at).toLocaleString();
}

async function saveMeasurements() {
  const weightValue = Number(weight.value);
  const waistValue = Number(waist.value);

  if (
    weight.value === "" ||
    waist.value === "" ||
    !Number.isFinite(weightValue) ||
    !Number.isFinite(waistValue) ||
    weightValue <= 0 ||
    waistValue <= 0
  ) {
    measurementMessage.textContent =
      "Please enter a valid weight and waist measurement.";
    return;
  }

  saveMeasurementsBtn.disabled = true;
  measurementMessage.textContent = "Saving...";

  const savedAt = new Date();

  const { error } = await db.from("weight_measurements").insert({
    weight_kg: weightValue,
    waist_cm: waistValue,
    saved_at: savedAt.toISOString(),
  });

  saveMeasurementsBtn.disabled = false;

  if (error) {
    console.error(error);
    measurementMessage.textContent =
      "Unable to save measurements. Please try again.";
    return;
  }

  measurementMessage.textContent =
    "Measurements saved — " + savedAt.toLocaleString();

  await loadMeasurements();
}

function getMonday(date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);

  const day = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - day);

  return monday;
}

function formatWeekLabel(date) {
  const monday = getMonday(date);
  const sunday = new Date(monday);

  sunday.setDate(sunday.getDate() + 6);

  const options = {
    month: "short",
    day: "numeric",
    year: "numeric",
  };

  return `Week of ${monday.toLocaleDateString(undefined, options)} – ${sunday.toLocaleDateString(undefined, options)}`;
}

async function loadMeasurements() {
  const { data, error } = await db
    .from("weight_measurements")
    .select("weight_kg, waist_cm, saved_at")
    .order("saved_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error(error);
    weeklyEntries.textContent = "Unable to load measurement history.";
    return;
  }

  weeklyEntries.replaceChildren();

  if (!data || data.length === 0) {
    latestWeight.textContent = "Weight: --";
    latestWaist.textContent = "Waist: --";
    latestDate.textContent = "No measurements saved yet.";
    weeklyEntries.textContent = "No weekly records yet.";
    return;
  }

  const latest = data[0];

  latestWeight.textContent = `Weight: ${latest.weight_kg} kg`;
  latestWaist.textContent = `Waist: ${latest.waist_cm} cm`;
  latestDate.textContent =
    "Saved " + new Date(latest.saved_at).toLocaleString();

  const groups = new Map();

  data.forEach((entry) => {
    const date = new Date(entry.saved_at);
    const monday = getMonday(date);
    const key = localDateString(monday);

    if (!groups.has(key)) {
      groups.set(key, {
        monday,
        entries: [],
      });
    }

    groups.get(key).entries.push(entry);
  });

  groups.forEach((group) => {
    const section = document.createElement("div");
    section.className = "weekGroup";

    const heading = document.createElement("h4");
    heading.textContent = formatWeekLabel(group.monday);
    section.appendChild(heading);

    group.entries.forEach((entry) => {
      const record = document.createElement("p");
      const date = new Date(entry.saved_at);

      record.textContent = `${date.toLocaleDateString()} · Weight: ${entry.weight_kg} kg · Waist: ${entry.waist_cm} cm`;

      section.appendChild(record);
    });

    weeklyEntries.appendChild(section);
  });
}

viewDate.value = localDateString(new Date());
