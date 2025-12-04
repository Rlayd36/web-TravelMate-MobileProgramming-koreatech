// ===== 지도 페이지 =====
let map = null;
let markers = [];
let geocoder = null;
let placesService = null;
let mapControlsInitialized = false;
let currentGeocodeRequestId = 0;

// Google Maps 초기화 (API 로드 후 호출)
window.initGoogleMap = function () {
  geocoder = new google.maps.Geocoder();

  // 지도 초기화
  const mapElement = document.getElementById("map");
  if (!mapElement) return;

  map = new google.maps.Map(mapElement, {
    center: { lat: 37.5665, lng: 126.978 }, // 서울 기본 위치
    zoom: 12,
    mapTypeControl: true,
    streetViewControl: true,
    fullscreenControl: true,
  });

  placesService = new google.maps.places.PlacesService(map);

  // 지도 정보 숨기기
  const mapInfo = document.getElementById("mapInfo");
  if (mapInfo) {
    mapInfo.style.display = "none";
  }

  // 기존 초기화 함수 호출
  initMapControls();
};

document.addEventListener("DOMContentLoaded", () => {
  // Google Maps API가 이미 로드되었는지 확인
  if (typeof google !== "undefined" && google.maps) {
    initGoogleMap();
  } else {
    // API가 아직 로드되지 않았으면 initMapControls만 실행
    initMapControls();
  }
});

function initMapControls() {
  // 이미 초기화되었으면 중복 실행 방지
  if (mapControlsInitialized) return;

  const tripSelect = document.getElementById("mapTripSelect");
  const daySelect = document.getElementById("mapDaySelect");

  if (!tripSelect || !daySelect) return;

  // 여행 선택 드롭다운 채우기
  tripSelect.innerHTML = '<option value="">여행 선택</option>';
  trips.forEach((trip) => {
    const option = document.createElement("option");
    option.value = trip.id;
    option.textContent = trip.name;
    tripSelect.appendChild(option);
  });

  tripSelect.addEventListener("change", (e) => {
    const tripId = e.target.value;
    if (tripId) {
      updateMapDaySelect(tripId);
      updateMap(tripId, null);
    } else {
      daySelect.innerHTML = '<option value="">Day 선택</option>';
      clearMap();
    }
  });

  daySelect.addEventListener("change", (e) => {
    const tripId = tripSelect.value;
    const day = e.target.value ? parseInt(e.target.value) : null;
    updateMap(tripId, day);
  });

  mapControlsInitialized = true;
}

function updateMapDaySelect(tripId) {
  const trip = trips.find((t) => t.id === tripId);
  if (!trip) return;

  const daySelect = document.getElementById("mapDaySelect");
  if (!daySelect) return;

  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  daySelect.innerHTML = '<option value="">Day 선택</option>';
  for (let i = 1; i <= days; i++) {
    const option = document.createElement("option");
    option.value = i;
    option.textContent = `Day ${i}`;
    daySelect.appendChild(option);
  }
}

function updateMap(tripId, day) {
  // 새로운 요청 ID 생성 (이전 요청과 구분하기 위해)
  const requestId = ++currentGeocodeRequestId;

  const trip = trips.find((t) => t.id === tripId);
  if (!trip) {
    return;
  }

  const placesContainer = document.getElementById("mapPlacesContainer");
  if (!placesContainer) {
    return;
  }

  // 기존 마커 제거
  clearMarkers();
  placesContainer.innerHTML = "";

  if (!map) {
    // 지도가 아직 초기화되지 않았으면 장소 리스트만 표시
    if (!day) {
      Object.keys(trip.schedules || {}).forEach((dayKey) => {
        const schedules = trip.schedules[dayKey];
        schedules.forEach((schedule) => {
          addMapPlaceItem(schedule, dayKey, null);
        });
      });
    } else {
      const dayKey = `day${day}`;
      const schedules = trip.schedules?.[dayKey] || [];
      schedules.forEach((schedule) => {
        addMapPlaceItem(schedule, dayKey, null);
      });
    }
    return;
  }

  const allSchedules = [];
  const bounds = new google.maps.LatLngBounds();

  if (!day) {
    // 모든 Day의 장소 표시
    Object.keys(trip.schedules || {}).forEach((dayKey) => {
      const schedules = trip.schedules[dayKey];
      schedules.forEach((schedule) => {
        allSchedules.push({ schedule, dayKey });
      });
    });
  } else {
    // 특정 Day의 장소만 표시
    const dayKey = `day${day}`;
    const schedules = trip.schedules?.[dayKey] || [];
    schedules.forEach((schedule) => {
      allSchedules.push({ schedule, dayKey });
    });
  }

  if (allSchedules.length === 0) {
    // 장소가 없으면 기본 위치로
    map.setCenter({ lat: 37.5665, lng: 126.978 });
    map.setZoom(12);
    return;
  }

  // 각 장소에 대해 Geocoding 수행
  let geocodeCount = 0;
  allSchedules.forEach(({ schedule, dayKey }, index) => {
    geocodePlace(schedule.place, (location) => {
      // 이전 요청의 결과인지 확인
      if (requestId !== currentGeocodeRequestId) {
        return; // 이전 요청의 결과이므로 무시
      }

      if (location) {
        const marker = addGoogleMarker(location, schedule, index);
        bounds.extend(location);
        addMapPlaceItem(schedule, dayKey, marker);
      } else {
        // Geocoding 실패 시에도 리스트에는 표시
        addMapPlaceItem(schedule, dayKey, null);
      }

      geocodeCount++;
      if (geocodeCount === allSchedules.length) {
        // 이전 요청의 결과인지 다시 확인
        if (requestId !== currentGeocodeRequestId) {
          return; // 이전 요청의 결과이므로 무시
        }

        // 모든 Geocoding이 완료되면 지도 범위 조정
        if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
          // 모든 마커가 같은 위치면 줌 레벨만 조정
          const extendPoint1 = new google.maps.LatLng(
            bounds.getNorthEast().lat() + 0.01,
            bounds.getNorthEast().lng() + 0.01
          );
          const extendPoint2 = new google.maps.LatLng(
            bounds.getNorthEast().lat() - 0.01,
            bounds.getNorthEast().lng() - 0.01
          );
          bounds.extend(extendPoint1);
          bounds.extend(extendPoint2);
        }
        if (map) {
          map.fitBounds(bounds);
        }
      }
    });
  });
}

function geocodePlace(placeName, callback) {
  if (!geocoder) {
    callback(null);
    return;
  }

  geocoder.geocode({ address: placeName }, (results, status) => {
    if (status === "OK" && results[0]) {
      const location = results[0].geometry.location;
      callback({ lat: location.lat(), lng: location.lng() });
    } else {
      console.warn(`Geocoding 실패: ${placeName}`, status);
      callback(null);
    }
  });
}

function addGoogleMarker(location, schedule, index) {
  if (!map) return null;

  const marker = new google.maps.Marker({
    position: location,
    map: map,
    title: schedule.place,
    label: {
      text: (index + 1).toString(),
      color: "white",
      fontSize: "12px",
      fontWeight: "bold",
    },
    animation: google.maps.Animation.DROP,
  });

  // 정보창 생성
  const infoWindow = new google.maps.InfoWindow({
    content: `
      <div style="padding: 0.5rem;">
        <h3 style="margin: 0 0 0.5rem 0; font-size: 1rem;">${escapeHtml(
          schedule.place
        )}</h3>
        <p style="margin: 0.25rem 0; font-size: 0.875rem; color: #666;">
          ${convertTo12Hour(schedule.time)}
          ${schedule.tag ? ` · ${escapeHtml(schedule.tag)}` : ""}
        </p>
        ${
          schedule.memo
            ? `<p style="margin: 0.25rem 0; font-size: 0.875rem; color: #666;">${escapeHtml(
                schedule.memo
              )}</p>`
            : ""
        }
      </div>
    `,
  });

  // 마커 클릭 시 정보창 표시
  marker.addListener("click", () => {
    // 다른 정보창 닫기
    markers.forEach((m) => {
      if (m.infoWindow) {
        m.infoWindow.close();
      }
    });
    infoWindow.open(map, marker);
  });

  const markerData = { marker, infoWindow, schedule };
  markers.push(markerData);

  return markerData;
}

function addMapPlaceItem(schedule, dayKey, markerData) {
  const placesContainer = document.getElementById("mapPlacesContainer");
  if (!placesContainer) return;

  const item = document.createElement("div");
  item.className = "map-place-item";

  const dayNum = dayKey.replace("day", "");
  item.innerHTML = `
        <div><strong>${escapeHtml(schedule.place)}</strong></div>
        <div style="font-size: 0.875rem; color: var(--text-secondary);">
            ${convertTo12Hour(schedule.time)} ${
    schedule.tag ? `· ${escapeHtml(schedule.tag)}` : ""
  }
        </div>
        ${
          schedule.memo
            ? `<div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">${escapeHtml(
                schedule.memo
              )}</div>`
            : ""
        }
    `;

  item.addEventListener("click", () => {
    if (markerData && markerData.marker && map) {
      // 지도에서 해당 마커로 이동
      map.setCenter(markerData.marker.getPosition());
      map.setZoom(15);

      // 정보창 열기
      markers.forEach((m) => {
        if (m.infoWindow) {
          m.infoWindow.close();
        }
      });
      if (markerData.infoWindow) {
        markerData.infoWindow.open(map, markerData.marker);
      }

      // 마커 애니메이션
      markerData.marker.setAnimation(google.maps.Animation.BOUNCE);
      setTimeout(() => {
        markerData.marker.setAnimation(null);
      }, 2000);
    }
  });

  placesContainer.appendChild(item);
}

function clearMarkers() {
  markers.forEach((markerData) => {
    if (markerData.marker) {
      markerData.marker.setMap(null);
    }
    if (markerData.infoWindow) {
      markerData.infoWindow.close();
    }
  });
  markers = [];
}

function clearMap() {
  clearMarkers();
  const placesContainer = document.getElementById("mapPlacesContainer");
  if (placesContainer) placesContainer.innerHTML = "";

  if (map) {
    map.setCenter({ lat: 37.5665, lng: 126.978 });
    map.setZoom(12);
  }
}
