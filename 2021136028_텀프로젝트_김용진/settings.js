// ===== 설정 페이지 =====
document.addEventListener("DOMContentLoaded", () => {
  const btnClearData = document.getElementById("btnClearData");

  if (btnClearData) {
    btnClearData.addEventListener("click", () => {
      if (
        confirm("모든 데이터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.")
      ) {
        localStorage.removeItem("travelmate_trips");
        trips = [];
        currentTripId = null;
        alert("모든 데이터가 삭제되었습니다.");
      }
    });
  }
});
