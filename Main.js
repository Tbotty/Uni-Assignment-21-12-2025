const form = document.getElementById("patientForm");
const table = document.getElementById("patientTable");
const statsEl = document.getElementById("stats");
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");

//DATA FIELDS FOR PATIENT FORM
const fields = ["firstName", "lastName", "dob", "height", "weight", "sex", "mobile", "email"];

// ---------------- REGEX VALIDATION ----------------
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

// ---------------- STORAGE FOR PATIENT DETAILS ----------------
function getPatients() {
  return JSON.parse(localStorage.getItem("patients") || "[]");
}

function savePatients(data) {
  localStorage.setItem("patients", JSON.stringify(data));
}

// ---------------- STATISTICS UTILITIES ----------------
function getAge(dob) {
  const diff = Date.now() - new Date(dob);
  return new Date(diff).getUTCFullYear() - 1970;
}

function calculateBMI(weight, height) {
  return (weight / ((height / 100) ** 2)).toFixed(1);
}

function bmiCategory(bmi) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

// ---------------- INLINE VALIDATION ----------------
fields.forEach(id => {
  const input = document.getElementById(id);
  input.addEventListener("input", () => validateField(input));
});

function validateField(input) {
  const valid = validators[input.id](input.value);
  input.nextElementSibling.textContent = valid ? "" : "Invalid input";
  return valid;

}

// ---------------- FORM SUBMIT ----------------
form.addEventListener("submit", e => {
  e.preventDefault();

  if (!fields.every(id => validateField(document.getElementById(id)))) return;

  const patients = getPatients();
  const id = form.patientId.value || generateId();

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
  form.patientId.value = "";
  render();
});

// ---------------- RENDER ----------------
function render(filter = "") {
  const patients = getPatients().filter(p =>
    `${p.firstName} ${p.lastName} ${p.mobile}`.toLowerCase().includes(filter)
  );

  table.innerHTML = "";
  emptyState.textContent = patients.length ? "" : "No patients found.";

  patients.forEach(p => {
    const bmi = calculateBMI(p.weight, p.height);

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${p.firstName} ${p.lastName}</td>
      <td>${getAge(p.dob)}</td>
      <td>${p.sex}</td>
      <td>${bmi}</td>
      <td>${bmiCategory(bmi)}</td>
      <td>
        <button data-edit="${p.id}">Edit</button>
        <button data-delete="${p.id}">Delete</button>
      </td>
    `;
    table.appendChild(row);
  });

  generateStats();
}

// ---------------- EVENT LISTENER ----------------
table.addEventListener("click", e => {
  if (e.target.dataset.edit) editPatient(e.target.dataset.edit);
  if (e.target.dataset.delete) deletePatient(e.target.dataset.delete);
});

// ---------------- EDIT ----------------
function editPatient(id) {
  const p = getPatients().find(p => p.id === id);
  if (!p) return;

  Object.keys(p).forEach(k => {
    if (form[k]) form[k].value = p[k];
  });

  form.patientId.value = p.id;
}

// -------------- DELETE ---------------
function deletePatient(id) {
  if (!confirm("Delete this patient?")) return;
  savePatients(getPatients().filter(p => p.id !== id));
  render();
}

// ---------------- SEARCH ----------------
searchInput.addEventListener("input", e =>
  render(e.target.value.toLowerCase())
);

// ---------------- STATISTICS ----------------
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
    <li>Patient count by BMI category: ${JSON.stringify(bmiCount)}</li>
    <li>Females aged ≥ 50: ${females50}</li>
  `;
}

function generateId() {
    return "id-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
  }
  
render();
