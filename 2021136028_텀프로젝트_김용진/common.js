// ===== 전역 변수 =====
let trips = [];
let currentTripId = null;
let currentDay = 1;

// ===== 데이터 관리 (localStorage) =====
function loadData() {
  const saved = localStorage.getItem("travelmate_trips");
  if (saved) {
    trips = JSON.parse(saved);
  }
}

function saveData() {
  localStorage.setItem("travelmate_trips", JSON.stringify(trips));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ===== 네비게이션 초기화 =====
function initNavigation() {
  // 모바일 메뉴 토글
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      mobileMenu.classList.toggle("active");
    });
  }
}

// ===== 유틸리티 함수 =====
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function convertTo12Hour(time24) {
  const [hours, minutes] = time24.split(":");
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// 초기화
document.addEventListener("DOMContentLoaded", () => {
  loadData();
  initNavigation();
});
