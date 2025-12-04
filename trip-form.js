document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const tripId = urlParams.get("id");

  if (tripId) {
    loadTripForEdit(tripId);
  }

  const form = document.getElementById("tripForm");
  if (form) {
    form.addEventListener("submit", handleTripSubmit);
  }
});

function loadTripForEdit(tripId) {
  const trip = trips.find((t) => t.id === tripId);
  if (!trip) {
    window.location.href = "index.html";
    return;
  }

  document.getElementById("formTitle").textContent = "여행 수정";
  document.getElementById("tripId").value = trip.id;
  document.getElementById("tripName").value = trip.name;
  document.getElementById("startDate").value = trip.startDate;
  document.getElementById("endDate").value = trip.endDate;
  document.getElementById("tripCity").value = trip.city || "";
  document.getElementById("tripMemo").value = trip.memo || "";
}

function handleTripSubmit(e) {
  e.preventDefault();

  const formData = new FormData(e.target);
  const tripId = formData.get("tripId");
  const tripData = {
    id: tripId || generateId(),
    name: formData.get("tripName"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    city: formData.get("tripCity"),
    memo: formData.get("tripMemo"),
    schedules: tripId
      ? trips.find((t) => t.id === tripId)?.schedules || {}
      : {},
  };

  if (tripId) {
    const index = trips.findIndex((t) => t.id === tripId);
    if (index !== -1) {
      trips[index] = tripData;
    }
  } else {
    trips.push(tripData);
  }

  saveData();
  window.location.href = "index.html";
}
