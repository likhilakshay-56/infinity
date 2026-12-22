
/* ==========================================
   JANSETU - GRIEVANCE INTELLIGENCE SYSTEM
   JavaScript
========================================== */

// ------------------------------------------
// 1. SAMPLE DATABASE
// ------------------------------------------

const STORAGE_KEY = "jansetu_complaints_v2";

const sampleComplaints = [];

let complaints;

try {
    const saved = localStorage.getItem(STORAGE_KEY);

    complaints = saved
        ? JSON.parse(saved)
        : sampleComplaints.map(item => ({...item}));

    if (!Array.isArray(complaints)) {
        throw new Error("Invalid saved data");
    }

} catch (error) {

    complaints = sampleComplaints.map(item => ({...item}));

}

let nextId = Math.max(
    1008,
    ...complaints.map(item => Number(item.id.split("-")[1]) || 0)
) + 1;


// ------------------------------------------
// 2. SAVE DATABASE
// ------------------------------------------

function saveData() {

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(complaints)
        );
        return true;
    } catch (error) {
        console.warn("Could not save: storage full or unavailable.");
        return false;
    }

}


// ------------------------------------------
// 3. CATEGORY AND DEPARTMENT MAPPING
// ------------------------------------------

const categoryRules = [

    {
        category: "Water Supply",
        department: "Water Supply Department",
        keywords: [
            "water", "supply", "tap", "pipeline",
            "drinking water", "నీరు", "తాగునీరు", "पानी"
        ]
    },

    {
        category: "Sanitation",
        department: "Sanitation Department",
        keywords: [
            "garbage", "waste", "dustbin",
            "cleanliness", "చెత్త", "कचरा"
        ]
    },

    {
        category: "Roads",
        department: "Roads Department",
        keywords: [
            "road", "pothole", "street",
            "footpath", "రోడ్డు", "सड़क"
        ]
    },

    {
        category: "Electricity",
        department: "Electricity Department",
        keywords: [
            "electricity", "power", "current",
            "light", "wire", "విద్యుత్", "बिजली"
        ]
    },

    {
        category: "Drainage",
        department: "Sanitation Department",
        keywords: [
            "drain", "drainage", "sewage",
            "overflow", "మురుగు"
        ]
    },

    {
        category: "Healthcare",
        department: "Health Department",
        keywords: [
            "hospital", "health", "doctor",
            "medical", "ఆసుపత్రి", "अस्पताल"
        ]
    },

    {
        category: "Ration",
        department: "Civil Supplies Department",
        keywords: [
            "ration", "food", "pds",
            "రేషన్", "राशन"
        ]
    }

];


// ------------------------------------------
// 4. AUTOMATIC CLASSIFICATION
// ------------------------------------------

function classifyComplaint(text) {

    const message = text.toLowerCase();

    for (const item of categoryRules) {

        const matched = item.keywords.some(keyword =>
            message.includes(keyword.toLowerCase())
        );

        if (matched) {
            return item;
        }

    }

    return {
        category: "General Complaint",
        department: "District Grievance Cell"
    };

}


// ------------------------------------------
// 5. INTENSITY ASSESSMENT
// ------------------------------------------

function calculateIntensity(text) {

    const message = text.toLowerCase();

    const criticalWords = [
        "life threatening",
        "emergency",
        "contamination",
        "electrocution",
        "major fire",
        "collapsed",
        "severe flooding",
        "dangerous electrical"
    ];

    const highWords = [
        "urgent",
        "dangerous",
        "serious",
        "severe",
        "overflow",
        "blocked",
        "three days",
        "four days",
        "five days"
    ];

    const mediumWords = [
        "not working",
        "not available",
        "problem",
        "delay",
        "two days"
    ];

    if (criticalWords.some(word => message.includes(word))) {
        return "Critical";
    }

    if (highWords.some(word => message.includes(word))) {
        return "High";
    }

    if (mediumWords.some(word => message.includes(word))) {
        return "Medium";
    }

    return "Low";

}


// ------------------------------------------
// 6. SIMILAR COMPLAINT DETECTION
// ------------------------------------------

function findSimilarComplaints(complaint) {

    return complaints.filter(item =>

        item.id !== complaint.id &&

        item.category === complaint.category &&

        item.location.trim().toLowerCase() ===
        complaint.location.trim().toLowerCase() &&

        item.status !== "Resolved"

    );

}


// ------------------------------------------
// 7. TIME AND AREA BASED ESCALATION
// ------------------------------------------

function updateIntensity() {

    const levels = ["Low", "Medium", "High", "Critical"];

    complaints.forEach(item => {

        if (item.status === "Resolved") return;

        let currentLevel = levels.indexOf(item.intensity);

        if (currentLevel < 0) currentLevel = 0;

        const ageHours =
            (Date.now() - item.createdAt) / 3600000;

        // Time escalation

        if (ageHours >= 48) {

            currentLevel = Math.max(currentLevel, 2);

        } else if (ageHours >= 24) {

            currentLevel = Math.max(currentLevel, 1);

        }

        // Area-based escalation

        const similar = findSimilarComplaints(item);

        const totalReports = similar.length + 1;

        if (totalReports >= 3) {
            currentLevel = Math.max(currentLevel, 2);
        }

        if (totalReports >= 5) {
            currentLevel = 3;
        }

        item.intensity = levels[currentLevel];

    });

    saveData();

}


// ------------------------------------------
// 8. DASHBOARD STATISTICS
// ------------------------------------------

function updateStatistics() {

    const counts = {
        Pending: 0,
        "In Progress": 0,
        Resolved: 0
    };

    const intensity = {
        Low: 0,
        Medium: 0,
        High: 0,
        Critical: 0
    };

    complaints.forEach(item => {

        counts[item.status]++;

        intensity[item.intensity]++;

    });

    const total = complaints.length;
    const pending = counts.Pending;
    const progress = counts["In Progress"];
    const resolved = counts.Resolved;

    const a = total ? resolved / total * 360 : 0;
    const b = total ? a + pending / total * 360 : 0;
    document.querySelector(".resolution-circle").style.background = total
        ? `conic-gradient(var(--green) 0 ${a}deg, var(--saffron) ${a}deg ${b}deg, var(--blue) ${b}deg 360deg)`
        : "#EDF0F4";

    const done = complaints.filter(c => c.status === "Resolved" && c.resolvedAt);
    document.getElementById("avgDays").textContent = done.length
        ? (done.reduce((n, c) => n + c.resolvedAt - c.createdAt, 0) / done.length / 86400000).toFixed(1) + " days"
        : "–";
    document.getElementById("photoCount").textContent = complaints.filter(c => c.photo).length;
    document.getElementById("duplicateCount").textContent =
        complaints.filter(c => c.status !== "Resolved" && findSimilarComplaints(c).length).length;

    document.getElementById("totalCount").textContent = total;

    document.getElementById("pendingCount").textContent = pending;

    document.getElementById("progressCount").textContent = progress;

    document.getElementById("resolvedCount").textContent = resolved;


    // Intensity numbers

    ["Low", "Medium", "High", "Critical"].forEach(level => {

        const count = intensity[level];

        document.getElementById(
            level.toLowerCase() + "Count"
        ).textContent = count;

    });


    // Resolution percentage

    const percentage = total
        ? ((resolved / total) * 100).toFixed(1)
        : 0;

    document.getElementById("resolutionRate").textContent =
        percentage + "%";


    document.getElementById("legendResolved").textContent = resolved;

    document.getElementById("legendPending").textContent = pending;

    document.getElementById("legendProgress").textContent = progress;

}


// ------------------------------------------
// 9. RENDER COMPLAINT TABLE
// ------------------------------------------

function renderComplaints() {

    const table = document.getElementById("complaintTable");

    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const statusFilter =
        document.getElementById("statusFilter").value;

    const intensityFilter =
        document.getElementById("intensityFilter").value;

    const priority = {
        Critical: 4,
        High: 3,
        Medium: 2,
        Low: 1
    };

    const sorted = [...complaints].sort((a, b) => {

        if (a.status === "Resolved" && b.status !== "Resolved") return 1;

        if (a.status !== "Resolved" && b.status === "Resolved") return -1;

        return priority[b.intensity] - priority[a.intensity];

    });

    const filtered = sorted.filter(item => {

        const text = [
            item.id,
            item.name,
            item.title,
            item.location,
            item.department
        ].join(" ").toLowerCase();

        const searchMatch = text.includes(search);

        const statusMatch =
            statusFilter === "All" || item.status === statusFilter;

        const intensityMatch =
            intensityFilter === "All" ||
            item.intensity === intensityFilter;

        return searchMatch && statusMatch && intensityMatch;

    });

    table.innerHTML = "";

    if (filtered.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:30px;">
                    No matching complaints found.
                </td>
            </tr>
        `;

    }

    filtered.forEach(item => {

        const row = document.createElement("tr");

        function createCell(content) {

            const td = document.createElement("td");

            if (content instanceof HTMLElement) {
                td.appendChild(content);
            } else {
                td.textContent = content;
            }

            row.appendChild(td);

        }

        createCell(item.id);

        const citizen = document.createElement("div");

        const title = document.createElement("strong");
        title.className = "issue-name";
        title.textContent = item.title;

        const name = document.createElement("small");
        name.className = "issue-citizen";
        name.textContent = item.name;

        citizen.append(title, name);

        createCell(citizen);

        createCell(item.location);

        createCell(item.department);

        const level = document.createElement("span");

        level.className = "level " + item.intensity.toLowerCase();

        level.textContent = item.intensity;

        createCell(level);

        createCell(photoCell(item.photo));

        const status = document.createElement("span");

        status.className =
            "status " +
            (item.status === "Resolved"
                ? "resolved"
                : item.status === "In Progress"
                    ? "progress"
                    : "pending");

        status.textContent = item.status;

        createCell(status);

        const select = document.createElement("select");

        select.className = "action-select";

        ["Pending", "In Progress", "Resolved"].forEach(value => {

            const option = document.createElement("option");

            option.value = value;
            option.textContent = value;
            option.selected = item.status === value;

            select.appendChild(option);

        });

        select.addEventListener("change", () => {

            item.status = select.value;
            item.resolvedAt = item.status === "Resolved" ? Date.now() : null;

            updateIntensity();

            refreshDashboard();

        });

        createCell(select);

        table.appendChild(row);

    });

    document.getElementById("tableCount").textContent =
        "Showing " + filtered.length + " of " +
        complaints.length + " records.";

}


// ------------------------------------------
// 10. CRITICAL COMPLAINT QUEUE
// ------------------------------------------

function renderCritical() {

    const container = document.getElementById("criticalList");

    container.innerHTML = "";

    const critical = complaints.filter(item =>
        item.intensity === "Critical" &&
        item.status !== "Resolved"
    );

    if (critical.length === 0) {

        const message = document.createElement("p");

        message.textContent = "No critical complaints currently.";

        container.appendChild(message);

        return;

    }

    critical.forEach(item => {

        const card = document.createElement("div");

        card.className = "critical-item";

        const heading = document.createElement("strong");

        heading.textContent =
            "CRITICAL · " + item.department;

        const description = document.createElement("p");

        description.textContent =
            item.id + " · " + item.title +
            " · " + item.location;

        card.append(heading, description);

        container.appendChild(card);

    });

}


// ------------------------------------------
// 11. COMPLAINT SUBMISSION
// ------------------------------------------

document.getElementById("grievanceForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const name =
        document.getElementById("citizenName").value.trim();

    const district =
        document.getElementById("district").value.trim();

    const location =
        document.getElementById("location").value.trim();

    const mobile =
        document.getElementById("mobile").value.trim();

    const language =
        document.getElementById("language").value;

    const selectedCategory =
        document.getElementById("category").value;

    const title =
        document.getElementById("complaintTitle").value.trim();

    const description =
        document.getElementById("description").value.trim();

    if (!name || !district || !location || !title || !description) {
        alert("Please complete all required fields.");
        return;
    }

    if (mobile && !/^\d{10}$/.test(mobile)) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
    }

    const text = title + " " + description;

    // Category detection

    const detected = classifyComplaint(text);

    let classification = detected;

    if (selectedCategory !== "auto" &&
        selectedCategory !== "Other") {

        classification = categoryRules.find(item =>
            item.category === selectedCategory
        ) || detected;

    }

    if (selectedCategory === "Other") {

        classification = {
            category: "General Complaint",
            department: "District Grievance Cell"
        };

    }

    // Initial intensity

    const initialIntensity = calculateIntensity(text);

    const complaint = {

        id: "JG-" + nextId++,

        name,
        mobile,
        district,
        location,
        language,
        title,
        description,

        category: classification.category,

        department: classification.department,

        intensity: initialIntensity,

        status: "Pending",

        createdAt: Date.now(),

        photo: currentPhoto

    };

    if (photoBusy) {
        alert("The photo is still being read. Please submit again in a moment.");
        return;
    }

    complaints.push(complaint);

    if (!saveData()) {
        complaints.pop();
        alert("Not saved: browser storage is full or blocked. Try without a photo.");
        return;
    }

    updateIntensity();

    refreshDashboard();

    // Show result

    const result =
        document.getElementById("submissionResult");

    result.style.display = "block";

    result.replaceChildren();

    const heading = document.createElement("h3");

    heading.textContent =
        "✓ Complaint Successfully Registered";

    result.appendChild(heading);

    const details = [
        "Complaint ID: " + complaint.id,
        "Category: " + complaint.category,
        "Department: " + complaint.department,
        "Initial Intensity: " + initialIntensity,
        "Current Intensity: " + complaint.intensity,
        "Status: Pending",
        "Language: " + language,
        "Photo: " + (complaint.photo ? describePhoto(complaint.photo) : "not attached"),
        "Similar unresolved complaints in this area: " +
            (findSimilarComplaints(complaint).length + 1)
    ];

    details.forEach(value => {

        const p = document.createElement("p");

        p.textContent = value;

        result.appendChild(p);

    });

    const note = document.createElement("p");

    note.textContent =
        "This is a prototype classification result. Please verify the department and urgency before official action.";

    result.appendChild(note);

    this.reset();

});


// ------------------------------------------
// 12. FILTERS AND SEARCH
// ------------------------------------------

document.getElementById("searchInput")
.addEventListener("input", renderComplaints);

document.getElementById("statusFilter")
.addEventListener("change", renderComplaints);

document.getElementById("intensityFilter")
.addEventListener("change", renderComplaints);


// ------------------------------------------
// 13. TREND CHART
// ------------------------------------------

function drawTrendChart() {

    const canvas = document.getElementById("trendChart");

    const ctx = canvas.getContext("2d");

    const year = new Date().getFullYear();
    const monthly = (key) => Array.from({length: 12}, (_, m) => complaints.filter(c => {
        const d = c[key] && new Date(c[key]);
        return d && d.getFullYear() === year && d.getMonth() === m;
    }).length);
    const data1 = monthly("createdAt");

    const data2 = monthly("resolvedAt");

    const max = Math.max(4, Math.ceil(Math.max(...data1, ...data2) / 4) * 4);

    const labels = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const width = canvas.clientWidth;

    const height = 230;

    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;

    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const left = 30;
    const right = 12;
    const top = 15;
    const bottom = 30;

    const chartWidth = width - left - right;

    const chartHeight = height - top - bottom;

    // Grid lines

    ctx.strokeStyle = "#E9EDF2";

    ctx.fillStyle = "#8793A1";

    ctx.font = "10px Arial";

    for (let i = 0; i <= 4; i++) {

        const y = top + chartHeight * i / 4;

        ctx.beginPath();

        ctx.moveTo(left, y);

        ctx.lineTo(width - right, y);

        ctx.stroke();

        ctx.fillText(String(max - i * max / 4), 2, y + 3);

    }

    function drawLine(data, color) {

        ctx.beginPath();

        ctx.strokeStyle = color;

        ctx.lineWidth = 2.5;

        data.forEach((value, i) => {

            const x = left + chartWidth * i / 11;

            const y = top + chartHeight * (1 - value / max);

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

        });

        ctx.stroke();

        data.forEach((value, i) => {

            const x = left + chartWidth * i / 11;

            const y = top + chartHeight * (1 - value / max);

            ctx.beginPath();

            ctx.arc(x, y, 3, 0, Math.PI * 2);

            ctx.fillStyle = color;

            ctx.fill();

        });

    }

    drawLine(data1, "#16834A");

    drawLine(data2, "#F28C28");

    labels.forEach((label, i) => {

        const x = left + chartWidth * i / 11;

        ctx.fillStyle = "#8793A1";

        ctx.textAlign = "center";

        ctx.fillText(label, x, height - 8);

    });

}


// ------------------------------------------
// 14. CATEGORY DOUGHNUT CHART
// ------------------------------------------

function drawCategoryChart() {

    const canvas = document.getElementById("categoryChart");

    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;

    const height = 230;

    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;

    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const main = ["Water Supply", "Sanitation", "Roads", "Electricity"];
    const colors = ["#F28C28", "#16834A", "#397DB8", "#7861B5", "#B7C1CE"];
    const categories = [...main, "Others"].map((name, i) => ({
        name, color: colors[i],
        value: complaints.filter(c => name === "Others" ? !main.includes(c.category) : c.category === name).length
    }));

    const total = categories.reduce(
        (sum, item) => sum + item.value, 0
    );

    const cx = width / 2;

    const cy = 103;

    const radius = Math.min(73, width * .24);

    let start = -Math.PI / 2;

    categories.forEach(item => {

        const angle = total ? item.value / total * Math.PI * 2 : 0;

        ctx.beginPath();

        ctx.moveTo(cx, cy);

        ctx.arc(cx, cy, radius, start, start + angle);

        ctx.closePath();

        ctx.fillStyle = item.color;

        ctx.fill();

        start += angle;

    });

    ctx.beginPath();

    ctx.arc(cx, cy, radius * .57, 0, Math.PI * 2);

    ctx.fillStyle = "#FFFFFF";

    ctx.fill();

    ctx.fillStyle = "#173B63";

    ctx.textAlign = "center";

    ctx.font = "bold 20px Arial";

    ctx.fillText(total, cx, cy + 4);

    ctx.font = "10px Arial";

    ctx.fillStyle = "#8793A1";

    ctx.fillText("Complaints", cx, cy + 19);

    // Legend

    const legendY = 205;

    ctx.font = "9px Arial";

    ctx.textAlign = "left";

    const gap = width / 3;

    categories.forEach((item, i) => {

        const x = 5 + (i % 3) * gap;

        const y = legendY + Math.floor(i / 3) * 16;

        ctx.fillStyle = item.color;

        ctx.fillRect(x, y - 7, 7, 7);

        ctx.fillStyle = "#596879";

        ctx.fillText(item.name, x + 11, y);

    });

}


// ------------------------------------------
// 15. DEPARTMENT PERFORMANCE
// ------------------------------------------

function renderDepartmentChart() {

    const container =
        document.getElementById("departmentChart");

    const departments = [...new Set(complaints.map(c => c.department))].map(name => {
        const all = complaints.filter(c => c.department === name);
        return {name, value: Math.round(all.filter(c => c.status === "Resolved").length / all.length * 100)};
    });

    container.innerHTML = "";

    departments.forEach(item => {

        const row = document.createElement("div");

        row.className = "department-row";

        const name = document.createElement("span");

        name.textContent = item.name;

        const bar = document.createElement("div");

        bar.className = "department-bar";

        const fill = document.createElement("div");

        fill.className = "department-fill";

        fill.style.width = item.value + "%";

        bar.appendChild(fill);

        const percentage = document.createElement("strong");

        percentage.textContent = item.value + "%";

        row.append(name, bar, percentage);

        container.appendChild(row);

    });

}


// ------------------------------------------
// 16. REFRESH ALL DASHBOARD COMPONENTS
// ------------------------------------------

function refreshDashboard() {

    updateStatistics();

    renderComplaints();

    renderCritical();

    renderDepartmentChart();

    drawTrendChart();

    drawCategoryChart();

}


// ------------------------------------------
// 17. DATE AND NAVIGATION
// ------------------------------------------

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });


document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", function() {

        document.querySelectorAll(".nav-link")
            .forEach(item => item.classList.remove("active"));

        this.classList.add("active");

    });

});


// ------------------------------------------
// 18. INITIALIZE WEBSITE
// ------------------------------------------

updateIntensity();

refreshDashboard();


// Reassess unresolved complaints every minute

setInterval(() => {

    updateIntensity();

    refreshDashboard();

}, 60000);


// Redraw charts when screen size changes

window.addEventListener("resize", () => {

    drawTrendChart();

    drawCategoryChart();

});
