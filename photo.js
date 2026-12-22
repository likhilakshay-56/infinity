// Photo upload: reads date, time and GPS from the image
let currentPhoto = null;
let photoBusy = false;
let photoJob = 0;

const el = id => document.getElementById(id);
const when = t => new Date(t).toLocaleString("en-IN");

function describePhoto(p) {
    const gps = p.lat == null ? "GPS not available"
        : `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)} (${p.gpsSource})`;
    return `${when(p.takenAt)} (${p.timeSource}); ${gps}`;
}

// Shrink the image so it fits in browser storage
async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const k = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = img.width * k;
        c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL("image/jpeg", 0.7);
    } finally {
        URL.revokeObjectURL(url);
    }
}

function clearPhoto() {
    photoJob++;
    currentPhoto = null;
    photoBusy = false;
    el("photoPreview").hidden = true;
    el("gpsBtn").hidden = true;
    el("photoInfo").textContent = "";
}

el("photo").addEventListener("change", async event => {
    clearPhoto();
    const file = event.target.files[0];
    if (!file) return;
    const job = photoJob;
    photoBusy = true;
    el("photoInfo").textContent = "Reading photo...";
    let meta = {}, gps, data;
    // Metadata must be read from the original file, before shrinking
    try { meta = await exifr.parse(file, ["DateTimeOriginal"]) || {}; } catch (e) {}
    try { gps = await exifr.gps(file); } catch (e) {}
    try { data = await shrink(file); } catch (e) {}
    if (job !== photoJob) return;
    photoBusy = false;
    if (!data) {
        el("photoInfo").textContent = "This image could not be opened. Choose a JPG or PNG.";
        event.target.value = "";
        return;
    }
    const hasGps = gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude);
    currentPhoto = {
        data,
        takenAt: +(meta.DateTimeOriginal || file.lastModified),
        timeSource: meta.DateTimeOriginal ? "from photo" : "file date, not verified",
        lat: hasGps ? gps.latitude : null,
        lng: hasGps ? gps.longitude : null,
        gpsSource: hasGps ? "from photo" : ""
    };
    el("photoPreview").src = data;
    el("photoPreview").hidden = false;
    el("gpsBtn").hidden = hasGps;
    el("photoInfo").textContent = describePhoto(currentPhoto);
});

el("gpsBtn").addEventListener("click", () => {
    const job = photoJob;
    if (!navigator.geolocation) {
        el("photoInfo").textContent = "This browser cannot get your location.";
        return;
    }
    el("photoInfo").textContent = "Getting location...";
    navigator.geolocation.getCurrentPosition(pos => {
        if (job !== photoJob) return;
        currentPhoto.lat = pos.coords.latitude;
        currentPhoto.lng = pos.coords.longitude;
        currentPhoto.gpsSource = "device location at upload";
        el("gpsBtn").hidden = true;
        el("photoInfo").textContent = describePhoto(currentPhoto);
    }, () => {
        el("photoInfo").textContent = "Location not received. Allow location access and try again.";
    }, { enableHighAccuracy: true, timeout: 15000 });
});

el("grievanceForm").addEventListener("reset", clearPhoto);

// Table cell: thumbnail, date/time and map link
function photoCell(p) {
    const box = document.createElement("div");
    box.className = "proof";
    if (!p) { box.textContent = "No photo"; return box; }
    const img = document.createElement("img");
    img.className = "thumb";
    img.src = p.data;
    img.alt = "Complaint photo";
    const text = document.createElement("small");
    text.textContent = describePhoto(p);
    box.append(img, text);
    if (p.lat != null) {
        const a = document.createElement("a");
        a.href = `https://www.google.com/maps?q=${p.lat},${p.lng}`;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "Open map";
        box.append(document.createElement("br"), a);
    }
    return box;
}
