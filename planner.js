document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const tripId = urlParams.get("tripId");

  if (tripId) {
    currentTripId = tripId;
    currentDay = 1;
    initPlanner();
  } else {
    window.location.href = "index.html";
  }

  const btnAddSchedule = document.getElementById("btnAddSchedule");
  const btnCloseScheduleForm = document.getElementById("btnCloseScheduleForm");
  const btnCancelScheduleForm = document.getElementById(
    "btnCancelScheduleForm"
  );
  const scheduleForm = document.getElementById("scheduleForm");

  if (btnAddSchedule) {
    btnAddSchedule.addEventListener("click", () => {
      openScheduleForm();
    });
  }

  if (btnCloseScheduleForm) {
    btnCloseScheduleForm.addEventListener("click", closeScheduleForm);
  }

  if (btnCancelScheduleForm) {
    btnCancelScheduleForm.addEventListener("click", closeScheduleForm);
  }

  if (scheduleForm) {
    scheduleForm.addEventListener("submit", handleScheduleSubmit);
  }
});

function initPlanner() {
  const trip = trips.find((t) => t.id === currentTripId);
  if (!trip) {
    window.location.href = "index.html";
    return;
  }

  // 여행 정보
  document.getElementById("plannerTripName").textContent = trip.name;
  document.getElementById("plannerTripDates").textContent = `${formatDate(
    new Date(trip.startDate)
  )} ~ ${formatDate(new Date(trip.endDate))}`;
  document.getElementById("plannerTripCity").textContent = trip.city
    ? `📍 ${trip.city}`
    : "";

  // Day 리스트
  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  renderDaysList(days);
  renderSchedule();
}

function renderDaysList(totalDays) {
  // PC
  const daysList = document.getElementById("daysList");
  if (daysList) {
    daysList.innerHTML = "";

    for (let i = 1; i <= totalDays; i++) {
      const dayBtn = document.createElement("button");
      dayBtn.className = `day-btn ${i === currentDay ? "active" : ""}`;
      const trip = trips.find((t) => t.id === currentTripId);
      dayBtn.textContent = `Day ${i} (${formatDate(
        addDays(new Date(trip.startDate), i - 1)
      )})`;
      dayBtn.addEventListener("click", () => {
        currentDay = i;
        renderDaysList(totalDays);
        renderSchedule();
      });
      daysList.appendChild(dayBtn);
    }
  }

  // 모바일
  const daySelector = document.getElementById("daySelectorMobile");
  if (daySelector) {
    daySelector.innerHTML = `
            <select id="daySelectMobile" class="filter-select" style="width: 100%;">
                ${Array.from({ length: totalDays }, (_, i) => i + 1)
                  .map(
                    (day) =>
                      `<option value="${day}" ${
                        day === currentDay ? "selected" : ""
                      }>Day ${day}</option>`
                  )
                  .join("")}
            </select>
        `;

    const daySelect = document.getElementById("daySelectMobile");
    if (daySelect) {
      daySelect.addEventListener("change", (e) => {
        currentDay = parseInt(e.target.value);
        renderSchedule();
      });
    }
  }
}

function renderSchedule() {
  const scheduleList = document.getElementById("scheduleList");
  const emptySchedule = document.getElementById("emptySchedule");
  const currentDayTitle = document.getElementById("currentDayTitle");

  if (!scheduleList || !emptySchedule || !currentDayTitle) return;

  currentDayTitle.textContent = `Day ${currentDay}`;

  const trip = trips.find((t) => t.id === currentTripId);
  if (!trip) return;

  const dayKey = `day${currentDay}`;
  const schedules = trip.schedules?.[dayKey] || [];

  scheduleList.innerHTML = "";

  if (schedules.length === 0) {
    emptySchedule.style.display = "block";
    return;
  }

  emptySchedule.style.display = "none";

  const sortedSchedules = [...schedules].sort((a, b) => {
    return a.time.localeCompare(b.time);
  });

  sortedSchedules.forEach((schedule, index) => {
    const originalIndex = schedules.indexOf(schedule);
    const card = createScheduleCard(schedule, originalIndex);
    scheduleList.appendChild(card);
  });
}

function createScheduleCard(schedule, originalIndex) {
  const card = document.createElement("div");
  card.className = "schedule-card";

  const time12h = convertTo12Hour(schedule.time);

  card.innerHTML = `
        <div class="schedule-card-header">
            <div>
                <div class="schedule-time">${time12h}</div>
                <div class="schedule-place">${escapeHtml(schedule.place)}</div>
                ${
                  schedule.tag
                    ? `<span class="schedule-tag">${escapeHtml(
                        schedule.tag
                      )}</span>`
                    : ""
                }
            </div>
            <div class="schedule-actions">
                <button class="schedule-action" onclick="editSchedule(${originalIndex})" title="수정">✏️</button>
                <button class="schedule-action" onclick="deleteSchedule(${originalIndex})" title="삭제">🗑️</button>
            </div>
        </div>
        ${
          schedule.memo
            ? `<div class="schedule-memo">${escapeHtml(schedule.memo)}</div>`
            : ""
        }
    `;

  return card;
}

function openScheduleForm(scheduleIndex = null) {
  const trip = trips.find((t) => t.id === currentTripId);
  if (!trip) return;

  const dayKey = `day${currentDay}`;
  const schedules = trip.schedules?.[dayKey] || [];

  const modal = document.getElementById("scheduleModal");
  const formTitle = document.getElementById("scheduleFormTitle");
  const form = document.getElementById("scheduleForm");

  if (!modal || !formTitle || !form) return;

  formTitle.textContent = scheduleIndex !== null ? "일정 수정" : "일정 추가";
  form.reset();
  document.getElementById("scheduleId").value =
    scheduleIndex !== null ? scheduleIndex : "";
  document.getElementById("scheduleDay").value = currentDay;

  if (scheduleIndex !== null && schedules[scheduleIndex]) {
    const schedule = schedules[scheduleIndex];
    document.getElementById("scheduleTime").value = schedule.time;
    document.getElementById("schedulePlace").value = schedule.place;
    document.getElementById("scheduleTag").value = schedule.tag || "";
    document.getElementById("scheduleMemo").value = schedule.memo || "";
  }

  modal.classList.remove("hidden");
}

function closeScheduleForm() {
  const modal = document.getElementById("scheduleModal");
  if (modal) {
    modal.classList.add("hidden");
  }
}

function handleScheduleSubmit(e) {
  e.preventDefault();

  const formData = new FormData(e.target);
  const scheduleIndex = formData.get("scheduleId");
  const day = parseInt(formData.get("scheduleDay"));

  const scheduleData = {
    time: formData.get("scheduleTime"),
    place: formData.get("schedulePlace"),
    tag: formData.get("scheduleTag"),
    memo: formData.get("scheduleMemo"),
  };

  const trip = trips.find((t) => t.id === currentTripId);
  if (!trip) return;

  if (!trip.schedules) trip.schedules = {};
  const dayKey = `day${day}`;
  if (!trip.schedules[dayKey]) trip.schedules[dayKey] = [];

  if (scheduleIndex !== "") {
    // 수정
    trip.schedules[dayKey][parseInt(scheduleIndex)] = scheduleData;
  } else {
    // 추가
    trip.schedules[dayKey].push(scheduleData);
  }

  saveData();
  closeScheduleForm();
  renderSchedule();
}

function editSchedule(index) {
  openScheduleForm(index);
}

function deleteSchedule(index) {
  if (!confirm("이 일정을 삭제하시겠습니까?")) return;

  const trip = trips.find((t) => t.id === currentTripId);
  if (!trip) return;

  const dayKey = `day${currentDay}`;
  if (trip.schedules?.[dayKey]) {
    trip.schedules[dayKey].splice(index, 1);
    saveData();
    renderSchedule();
  }
}

// 전역 함수 노출
window.editSchedule = editSchedule;
window.deleteSchedule = deleteSchedule;
