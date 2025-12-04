document.addEventListener("DOMContentLoaded", () => {
  const btnNewTrip = document.getElementById("btnNewTrip");
  const searchInput = document.getElementById("searchTrips");
  const filterSelect = document.getElementById("filterTrips");

  if (btnNewTrip) {
    btnNewTrip.addEventListener("click", () => {
      window.location.href = "trip-form.html";
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", renderTrips);
  }

  if (filterSelect) {
    filterSelect.addEventListener("change", renderTrips);
  }

  renderTrips();
});

function renderTrips() {
  const container = document.getElementById("tripsContainer");
  const emptyState = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchTrips");
  const filterSelect = document.getElementById("filterTrips");

  if (!container || !emptyState) return;

  const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
  const filter = filterSelect ? filterSelect.value : "all";

  let filteredTrips = trips.filter((trip) => {
    const matchesSearch = trip.name.toLowerCase().includes(searchTerm);
    if (!matchesSearch) return false;

    if (filter === "all") return true;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);

    if (filter === "upcoming") return startDate > today;
    if (filter === "ongoing") return startDate <= today && endDate >= today;
    if (filter === "past") return endDate < today;

    return true;
  });

  container.innerHTML = "";

  if (filteredTrips.length === 0) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  filteredTrips.forEach((trip) => {
    const card = createTripCard(trip);
    container.appendChild(card);
  });
}

function createTripCard(trip) {
  const card = document.createElement("div");
  card.className = "trip-card";

  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  card.innerHTML = `
        <div class="trip-card-header">
            <div>
                <div class="trip-card-title">${escapeHtml(trip.name)}</div>
                <div class="trip-card-info">
                    📅 ${formatDate(startDate)} ~ ${formatDate(
    endDate
  )} (${days}일)
                </div>
                ${
                  trip.city
                    ? `<div class="trip-card-info">📍 ${escapeHtml(
                        trip.city
                      )}</div>`
                    : ""
                }
            </div>
            <div class="trip-card-actions">
                <button class="trip-card-action" onclick="editTrip('${
                  trip.id
                }')" title="수정">✏️</button>
                <button class="trip-card-action" onclick="deleteTrip('${
                  trip.id
                }')" title="삭제">🗑️</button>
            </div>
        </div>
        ${
          trip.memo
            ? `<div class="trip-card-memo">${escapeHtml(trip.memo)}</div>`
            : ""
        }
    `;

  card.addEventListener("click", (e) => {
    if (!e.target.closest(".trip-card-actions")) {
      openPlanner(trip.id);
    }
  });

  return card;
}

function editTrip(tripId) {
  window.location.href = `trip-form.html?id=${tripId}`;
}

function deleteTrip(tripId) {
  if (!confirm("이 여행을 삭제하시겠습니까?")) return;

  trips = trips.filter((t) => t.id !== tripId);
  saveData();
  renderTrips();
}

function openPlanner(tripId) {
  window.location.href = `planner.html?tripId=${tripId}`;
}

// 전역 함수로 노출
window.editTrip = editTrip;
window.deleteTrip = deleteTrip;
