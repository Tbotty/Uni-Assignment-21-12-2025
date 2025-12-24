const form = document.getElementById("patientForm");
const table = document.getElementById("patientTable");
const statsEl = document.getElementById("stats");
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");

const fields = ["firstName", "lastName", "dob", "height", "weight", "sex", "mobile", "email"];

const validators = {
  firstName: v => /^[A-Za-z]{2,12}$/.test(v),
  lastName: v =>
    /^[A-Za-z]+([-''][A-Za-z]+)*$/.test(v) &&
    v.length >= 2 &&
    v.length <= 20 &&
    !/--|''|-'|' -/.test(v),
  dob: v => {
    const age = getAge(v);
    return age >= 0 && age <= 120;
  },
  height: v => v >= 30 && v <= 200,
  weight: v => v >= 1 && v <= 200,
  sex: v => ["male", "female"].includes(v),
  mobile: v => /^07\d{9}$/.test(v),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
};

// ---------- Utility ----------
function getPatients() {
  return JSON.parse(localStorage.getItem("patients") || "[]");
}

function savePatients(data) {
  localStorage.setItem("patients", JSON.stringify(data));
}

function getAge(dob) {
  const diff = Date.now() - new Date(dob);
  return new Date(diff).getUTCFullYear() - 1970;
}

function calculateBMI(w, h) {
  return (w / ((h / 100) ** 2)).toFixed(1);
}

function bmiCategory(bmi) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

// ---------- Validation ----------
fields.forEach(id => {
  const input = document.getElementById(id);
  input.addEventListener("input", () => validateField(input));
});

function validateField(input) {
  const valid = validators[input.id](input.value);
  input.nextElementSibling.textContent = valid ? "" : "Invalid input";
  return valid;
}

// ---------- Form Submit ----------
form.addEventListener("submit", e => {
  e.preventDefault();

  if (!fields.every(id => validateField(document.getElementById(id)))) return;

  const patients = getPatients();
  const id = form.patientId.value || crypto.randomUUID();

  const patient = {
    id,
    firstName: form.firstName.value,
    lastName: form.lastName.value,
    dob: form.dob.value,
    height: +form.height.value,
    weight: +form.weight.value,
    sex: form.sex.value,
    mobile: form.mobile.value,
    email: form.email.value,
    health: form.health.value
  };

  const index = patients.findIndex(p => p.id === id);
  index >= 0 ? patients[index] = patient : patients.push(patient);

  savePatients(patients);
  form.reset();
  render();
});

// ---------- Render ----------
function render(filter = "") {
  const patients = getPatients().filter(p =>
    `${p.firstName} ${p.lastName} ${p.mobile}`.toLowerCase().includes(filter)
  );

  table.innerHTML = "";
  emptyState.textContent = patients.length ? "" : "No patients found.";

  patients.forEach(p => {
    const bmi = calculateBMI(p.weight, p.height);
    table.innerHTML += `
      <tr>
        <td>${p.firstName} ${p.lastName}</td>
        <td>${getAge(p.dob)}</td>
        <td>${p.sex}</td>
        <td>${bmi}</td>
        <td>${bmiCategory(bmi)}</td>
        <td>
          <button onclick="editPatient('${p.id}')">Edit</button>
          <button onclick="deletePatient('${p.id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  generateStats();
}

// ---------- CRUD ----------
window.editPatient = id => {
  const p = getPatients().find(p => p.id === id);
  Object.keys(p).forEach(k => form[k] && (form[k].value = p[k]));
};

window.deletePatient = id => {
  if (!confirm("Delete this patient?")) return;
  savePatients(getPatients().filter(p => p.id !== id));
  render();
};

// ---------- Search ----------
searchInput.addEventListener("input", e =>
  render(e.target.value.toLowerCase())
);

// ---------- Statistics ----------
function generateStats() {
  const patients = getPatients();
  const bmiBySex = { male: [], female: [] };
  const bmiCount = { Underweight: 0, Normal: 0, Overweight: 0, Obese: 0 };

  patients.forEach(p => {
    const bmi = calculateBMI(p.weight, p.height);
    bmiBySex[p.sex]?.push(+bmi);
    bmiCount[bmiCategory(bmi)]++;
  });

  const avg = s =>
    bmiBySex[s].length
      ? (bmiBySex[s].reduce((a, b) => a + b) / bmiBySex[s].length).toFixed(1)
      : 0;

  const females50 = patients.filter(
    p => p.sex === "female" && getAge(p.dob) >= 50
  ).length;

  statsEl.innerHTML = `
    <li>Total Patients: ${patients.length}</li>
    <li>Average BMI (Male): ${avg("male")}</li>
    <li>Average BMI (Female): ${avg("female")}</li>
    <li>BMI Categories: ${JSON.stringify(bmiCount)}</li>
    <li>Females aged ≥ 50: ${females50}</li>
  `;
}

render();
