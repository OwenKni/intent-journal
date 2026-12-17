const SUPABASE_URL = "https://vdsicwzcjxztehamcksw.supabase.co";
const SUPABASE_KEY = "sb_publishable_oCGszKg2JB3H2XTXdRAagg_WHpGYe59";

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

unlockBtn.addEventListener("click", unlock);

password.addEventListener("keydown", (event) => {
  if (event.key === "Enter") unlock();
});

function unlock() {
  if (password.value !== PASSWORD) {
    lockMessage.textContent = "Incorrect password.";
    password.value = "";
    return;
  }

  lockScreen.hidden = true;
  app.hidden = false;
}

saveBtn.addEventListener("click", saveGoals);
viewBtn.addEventListener("click", viewGoals);

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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

  viewBtn.disabled = true;
  viewMessage.textContent = "Loading...";

  const start = new Date(`${selectedDate}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const { data, error } = await db
    .from("daily_goal_submissions")
    .select("goals, saved_at")
    .gte("saved_at", start.toISOString())
    .lt("saved_at", end.toISOString())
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

viewDate.value = localDateString(new Date());
