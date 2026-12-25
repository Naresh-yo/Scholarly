
/* =========================================
   SCHOLARLY - COMPLETE APPLICATION SCRIPT
========================================= */


/* =========================================
   1. FIREBASE CONFIGURATION
========================================= */

const firebaseConfig = {
    apiKey: "AIzaSyA453gdYKPDKdoZQQsfitaJmTnqDzCQH-0",
    authDomain: "scholarly-944bf.firebaseapp.com",
    projectId: "scholarly-944bf",
    storageBucket: "scholarly-944bf.firebasestorage.app",
    messagingSenderId: "654910239152",
    appId: "1:654910239152:web:1d78e2ee9a04c4737d6675",
    measurementId: "G-FX08XPFS52"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

console.log("Scholarly Firebase connected!");


/* =========================================
   2. ELEMENT REFERENCES
========================================= */

const authScreen = document.getElementById("authScreen");
const appContainer = document.querySelector(".app-container");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const showLoginButton = document.getElementById("showLogin");
const showSignupButton = document.getElementById("showSignup");

const googleLoginButton = document.getElementById("googleLogin");
const authMessage = document.getElementById("authMessage");

const logoutButton = document.getElementById("logoutButton");


/* =========================================
   3. AUTHENTICATION TAB SWITCHING
========================================= */

function showAuthMode(mode) {
    const isLogin = mode === "login";

    loginForm.hidden = !isLogin;
    signupForm.hidden = isLogin;

    showLoginButton.classList.toggle("active", isLogin);
    showSignupButton.classList.toggle("active", !isLogin);

    document.getElementById("authHeading").textContent =
        isLogin ? "Welcome back!" : "Create your account";

    document.getElementById("authDescription").textContent =
        isLogin
            ? "Sign in to continue your academic journey."
            : "Create your personal academic workspace.";

    authMessage.textContent = "";
}

showLoginButton.addEventListener("click", function () {
    showAuthMode("login");
});

showSignupButton.addEventListener("click", function () {
    showAuthMode("signup");
});


/* =========================================
   4. AUTHENTICATION MESSAGES
========================================= */

function displayAuthMessage(message, isError = true) {
    authMessage.textContent = message;

    authMessage.style.color = isError
        ? "#d04444"
        : "#27865a";
}


/* =========================================
   5. EMAIL LOGIN
========================================= */

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        displayAuthMessage("Signing you in...", false);

        await auth.signInWithEmailAndPassword(email, password);

    } catch (error) {
        console.error("Email login error:", error);
        displayAuthMessage(error.message);
    }
});


/* =========================================
   6. CREATE ACCOUNT
========================================= */

signupForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!name || password.length < 6) {
        displayAuthMessage(
            "Enter your name and a password of at least 6 characters."
        );
        return;
    }

    try {
        displayAuthMessage("Creating your account...", false);

        const result = await auth.createUserWithEmailAndPassword(
            email,
            password
        );

        await result.user.updateProfile({
            displayName: name
        });

        await result.user.reload();
        await saveStudentProfile(result.user);

    } catch (error) {
        console.error("Registration error:", error);
        displayAuthMessage(error.message);
    }
});


/* =========================================
   7. GOOGLE SIGN-IN
========================================= */

googleLoginButton.addEventListener("click", async function () {
    try {
        displayAuthMessage("Opening Google sign-in...", false);

        const provider = new firebase.auth.GoogleAuthProvider();

        provider.setCustomParameters({
            prompt: "select_account"
        });

        const result = await auth.signInWithPopup(provider);

        console.log("Google sign-in successful:", result.user.email);

    } catch (error) {
        console.error("Google sign-in error:", error);

        if (error.code === "auth/popup-closed-by-user") {
            displayAuthMessage("Google sign-in was cancelled.");
        } else if (error.code === "auth/unauthorized-domain") {
            displayAuthMessage(
                "This website domain is not authorized in Firebase."
            );
        } else {
            displayAuthMessage(error.code + ": " + error.message);
        }
    }
});


/* =========================================
   8. STUDENT PROFILE
========================================= */

function updateStudentProfile(user) {
    const studentName =
        user.displayName ||
        (user.email ? user.email.split("@")[0] : "Student");

    const initial = studentName.charAt(0).toUpperCase();

    document.getElementById("studentNameDisplay").textContent = studentName;
    document.getElementById("profileName").textContent = studentName;

    document.getElementById("sidebarInitial").textContent = initial;
    document.getElementById("topbarInitial").textContent = initial;

    if (user.photoURL) {
        displayProfilePicture(user.photoURL);
    } else {
        const savedPicture = localStorage.getItem(
            "scholarlyProfilePicture_" + user.uid
        );

        if (savedPicture) {
            displayProfilePicture(savedPicture);
        } else {
            clearProfilePicture();
        }
    }
}


async function saveStudentProfile(user) {
    try {
        const userRef = db.collection("users").doc(user.uid);
        const userSnapshot = await userRef.get();

        const profileData = {
            fullName: user.displayName ||
                (user.email ? user.email.split("@")[0] : "Student"),

            email: user.email || "",
            photoURL: user.photoURL || "",

            lastLoginAt:
                firebase.firestore.FieldValue.serverTimestamp()
        };

        if (!userSnapshot.exists) {
            profileData.createdAt =
                firebase.firestore.FieldValue.serverTimestamp();
        }

        await userRef.set(profileData, { merge: true });

        console.log("Student profile saved!");

    } catch (error) {
        console.error("Profile saving error:", error);
    }
}


/* =========================================
   9. PROFILE PICTURE
========================================= */

const profileInput = document.getElementById("profilePictureInput");

function displayProfilePicture(imageData) {
    ["sidebarProfileImage", "topbarProfileImage"].forEach(function (id) {
        const image = document.getElementById(id);

        image.src = imageData;
        image.hidden = false;
    });

    document.getElementById("sidebarInitial").hidden = true;
    document.getElementById("topbarInitial").hidden = true;
}

function clearProfilePicture() {
    ["sidebarProfileImage", "topbarProfileImage"].forEach(function (id) {
        const image = document.getElementById(id);

        image.removeAttribute("src");
        image.hidden = true;
    });

    document.getElementById("sidebarInitial").hidden = false;
    document.getElementById("topbarInitial").hidden = false;
}

profileInput.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        this.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Please select an image smaller than 5 MB.");
        this.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        const image = new Image();

        image.onload = function () {
            const canvas = document.createElement("canvas");
            const maxSize = 400;

            let width = image.width;
            let height = image.height;

            if (width > height && width > maxSize) {
                height = Math.round(height * maxSize / width);
                width = maxSize;
            } else if (height > maxSize) {
                width = Math.round(width * maxSize / height);
                height = maxSize;
            }

            canvas.width = width;
            canvas.height = height;

            canvas.getContext("2d").drawImage(
                image, 0, 0, width, height
            );

            const compressed = canvas.toDataURL("image/jpeg", 0.8);
            const user = auth.currentUser;

            if (!user) return;

            try {
                localStorage.setItem(
                    "scholarlyProfilePicture_" + user.uid,
                    compressed
                );

                displayProfilePicture(compressed);

            } catch (error) {
                alert("Unable to save this picture in browser storage.");
                console.error(error);
            }
        };

        image.src = event.target.result;
    };

    reader.readAsDataURL(file);
});


/* =========================================
   10. AUTHENTICATION STATE
========================================= */

auth.onAuthStateChanged(async function (user) {
    if (user) {
        authScreen.hidden = true;
        appContainer.hidden = false;

        updateStudentProfile(user);

        console.log("Student authenticated:", user.email);

        await saveStudentProfile(user);
        await loadSavedSemesters(user);

    } else {
        authScreen.hidden = false;
        appContainer.hidden = true;

        clearProfilePicture();

        console.log("No student is signed in.");
    }
});


/* =========================================
   11. LOGOUT
========================================= */

if (logoutButton) {
    logoutButton.addEventListener("click", async function (event) {
        event.preventDefault();

        if (!confirm("Are you sure you want to log out of Scholarly?")) {
            return;
        }

        try {
            await auth.signOut();

            showAuthMode("login");

            authScreen.hidden = false;
            appContainer.hidden = true;

            clearProfilePicture();

            console.log("Logged out successfully!");

        } catch (error) {
            console.error("Logout error:", error);
            alert("Unable to log out. Please try again.");
        }
    });
}


/* =========================================
   12. PAGE NAVIGATION
========================================= */

const navLinks = document.querySelectorAll(".nav-link");

const dashboardPage = document.getElementById("dashboardPage");
const calculatorPage = document.getElementById("calculatorPage");
const gradeCalculatorPage = document.getElementById("gradeCalculatorPage");
const analyticsPage = document.getElementById("analyticsPage");
const placeholderPage = document.getElementById("placeholderPage");
const focusPage = document.getElementById("focusPage");

const pageNames = {
    dashboard: "Dashboard",
    performance: "Academic Performance",
    subjects: "Subjects & Semesters",
    calculator: "Grade Calculator",
    analytics: "Analytics & Reports",
    focus: "FocusLock",
    planner: "Study Planner",
    revision: "Revision Cards",
    assignments: "Assignments",
    attendance: "Attendance",
    notes: "Notes Manager"
};

function openPage(page) {
    dashboardPage.hidden = page !== "dashboard";
    calculatorPage.hidden = page !== "performance";
    gradeCalculatorPage.hidden = page !== "calculator";
   
analyticsPage.hidden = page !== "analytics";
   focusPage.hidden = page !== "focus";
   document.getElementById("assignmentsPage").hidden = page !== "assignments";

const isPlaceholder = ![
    "dashboard",
    "performance",
    "calculator",
    "analytics"
    "Focus"
    "Analytics"
].includes(page);

placeholderPage.hidden = !isPlaceholder;

// Update navigation
navLinks.forEach(function (link) {
    link.classList.toggle(
        "active",
        link.dataset.page === page
    );
});


    document.getElementById("pageHeading").textContent =
        pageNames[page] || "Dashboard";

    document.getElementById("breadcrumb").textContent =
        pageNames[page] || "Dashboard";

    window.scrollTo(0, 0);
}

navLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
        event.preventDefault();
        openPage(this.dataset.page);
    });
});


/* =========================================
   13. QUICK ACTIONS
========================================= */

document.querySelectorAll("[data-goto]").forEach(function (button) {
    button.addEventListener("click", function () {
        openPage(this.dataset.goto);
    });
});


/* =========================================
   14. ACADEMIC PERFORMANCE CALCULATOR
========================================= */

const subjectRows = document.getElementById("subjectRows");

const addSubjectButton = document.getElementById("addSubject");
const calculateButton = document.getElementById("calculateSGPA");
const saveSemesterButton = document.getElementById("saveSemester");

const semesterSelect = document.getElementById("semesterSelect");

let calculatedSemesterData = null;


function addSubjectRow() {
    const row = document.createElement("div");

    row.className = "subject-row";

    row.innerHTML = `
        <input type="text"
               placeholder="Subject name"
               class="subject-name">

        <input type="number"
               placeholder="Credits"
               class="subject-credit"
               min="0.5"
               step="0.5">

        <input type="number"
               placeholder="Marks (0–100)"
               class="subject-grade"
               min="0"
               max="100"
               step="0.1">

        <button class="remove-subject"
                type="button">Remove</button>
    `;

    subjectRows.appendChild(row);
}

if (addSubjectButton) {
    addSubjectButton.addEventListener("click", addSubjectRow);
}


if (subjectRows) {
    subjectRows.addEventListener("click", function (event) {
        if (event.target.classList.contains("remove-subject")) {
            const rows = subjectRows.querySelectorAll(".subject-row");

            if (rows.length <= 1) {
                alert("At least one subject is required.");
                return;
            }

            event.target.closest(".subject-row").remove();

            calculatedSemesterData = null;

            document.getElementById("sgpaResult").hidden = true;
        }
    });

    subjectRows.addEventListener("input", function () {
        calculatedSemesterData = null;
        document.getElementById("sgpaResult").hidden = true;
    });
}

if (semesterSelect) {
    semesterSelect.addEventListener("change", function () {
        calculatedSemesterData = null;
        document.getElementById("sgpaResult").hidden = true;
    });
}


/* CALCULATE WEIGHTED AVERAGE */

if (calculateButton) {
    calculateButton.addEventListener("click", function () {
        const rows = subjectRows.querySelectorAll(".subject-row");

        let totalCredits = 0;
        let totalPoints = 0;
        let valid = true;

        const subjects = [];

        rows.forEach(function (row) {
            const name = row.querySelector(".subject-name").value.trim();
            const creditInput = row.querySelector(".subject-credit");
            const gradeInput = row.querySelector(".subject-grade");

            const credits = Number(creditInput.value);
            const grade = Number(gradeInput.value);

            if (
                !name ||
                creditInput.value === "" ||
                gradeInput.value === "" ||
                !Number.isFinite(credits) ||
                !Number.isFinite(grade) ||
                credits <= 0 ||
                grade < 0 ||
                grade > 100
            ) {
                valid = false;
                return;
            }

            totalCredits += credits;
            totalPoints += credits * grade;

            subjects.push({
                name: name,
                credits: credits,
                gradePoint: grade
            });
        });

        if (!valid || totalCredits === 0) {
            calculatedSemesterData = null;

            alert(
                "Please enter valid subject names, credits and marks between 0 and 100."
            );

            return;
        }

        const average = totalPoints / totalCredits;

        calculatedSemesterData = {
            subjects: subjects,
            totalCredits: totalCredits,
            totalPoints: totalPoints,
            sgpa: Number(average.toFixed(2))
        };

        document.getElementById("sgpaValue").textContent =
            average.toFixed(2);

        document.getElementById("creditSummary").textContent =
            "Total credits: " + totalCredits;

        document.getElementById("gradeSummary").textContent =
            "Total weighted marks: " + totalPoints.toFixed(2);

        document.getElementById("sgpaResult").hidden = false;
    });
}


/* =========================================
   15. SAVE SEMESTER - MERGE SUBJECTS
========================================= */

if (saveSemesterButton) {
    saveSemesterButton.addEventListener("click", async function () {
        const user = auth.currentUser;

        if (!user) {
            alert("Please log in before saving.");
            return;
        }

        if (!calculatedSemesterData) {
            alert("Please calculate your average first.");
            return;
        }

        const semester = semesterSelect.value;

        try {
            saveSemesterButton.disabled = true;
            saveSemesterButton.textContent = "Saving...";

            const semesterRef = db
                .collection("users")
                .doc(user.uid)
                .collection("semesters")
                .doc("semester_" + semester);

            const existingSemester = await semesterRef.get();

            let existingSubjects = [];

            if (existingSemester.exists) {
                const confirmUpdate = confirm(
                    "This semester already has saved results. " +
                    "New subjects will be added, and subjects with matching names will be updated. Continue?"
                );

                if (!confirmUpdate) return;

                const oldData = existingSemester.data();

                existingSubjects = Array.isArray(oldData.subjects)
                    ? oldData.subjects
                    : [];
            }

            // MERGE EXISTING AND NEW SUBJECTS

            const mergedSubjects = [...existingSubjects];

            calculatedSemesterData.subjects.forEach(function (newSubject) {
                const existingIndex = mergedSubjects.findIndex(function (subject) {
                    return String(subject.name || "").trim().toLowerCase() ===
                        newSubject.name.trim().toLowerCase();
                });

                if (existingIndex !== -1) {
                    mergedSubjects[existingIndex] = newSubject;
                } else {
                    mergedSubjects.push(newSubject);
                }
            });

            // RECALCULATE TOTALS USING ALL SUBJECTS

            let totalCredits = 0;
            let totalWeightedPoints = 0;

            mergedSubjects.forEach(function (subject) {
                const credits = Number(subject.credits) || 0;
                const marks = Number(subject.gradePoint) || 0;

                totalCredits += credits;
                totalWeightedPoints += credits * marks;
            });

            const average = totalCredits > 0
                ? totalWeightedPoints / totalCredits
                : 0;

            const semesterData = {
                semester: Number(semester),
                sgpa: Number(average.toFixed(2)),
                totalCredits: totalCredits,
                totalWeightedPoints: totalWeightedPoints,
                subjects: mergedSubjects,

                updatedAt:
                    firebase.firestore.FieldValue.serverTimestamp()
            };

            if (!existingSemester.exists) {
                semesterData.createdAt =
                    firebase.firestore.FieldValue.serverTimestamp();
            }

            await semesterRef.set(semesterData, { merge: true });

            await loadSavedSemesters(user);

            alert(
                "Semester " + semester + " saved successfully!\n" +
                "Total subjects: " + mergedSubjects.length
            );

        } catch (error) {
            console.error("Semester saving error:", error);
            alert("Unable to save semester results: " + error.message);

        } finally {
            saveSemesterButton.disabled = false;
            saveSemesterButton.textContent = "Save Semester Results";
        }
    });
}


/* =========================================
   16. ANALYTICS & REPORTS
========================================= */

function renderAnalytics(semesters, overallAverage, totalSubjects) {
    const averageElement = document.getElementById("analyticsAverage");
    const semestersElement = document.getElementById("analyticsSemesters");
    const subjectsElement = document.getElementById("analyticsSubjects");
    const trendElement = document.getElementById("analyticsTrend");

    const chartElement = document.getElementById("analyticsSemesterChart");
    const topSubjectElement = document.getElementById("analyticsTopSubject");
    const lowSubjectElement = document.getElementById("analyticsLowSubject");
    const subjectListElement = document.getElementById("analyticsSubjectList");
    const insightElement = document.getElementById("analyticsInsight");

    if (
        !averageElement ||
        !semestersElement ||
        !subjectsElement ||
        !trendElement ||
        !chartElement ||
        !topSubjectElement ||
        !lowSubjectElement ||
        !subjectListElement ||
        !insightElement
    ) {
        console.error("Some Analytics HTML elements are missing.");
        return;
    }

    averageElement.textContent =
        semesters.length ? overallAverage.toFixed(2) + " / 100" : "—";

    semestersElement.textContent = semesters.length;
    subjectsElement.textContent = totalSubjects;

    let trend = "—";
    let trendDifference = 0;

    if (semesters.length >= 2) {
        const previous = Number(semesters[semesters.length - 2].sgpa);
        const latest = Number(semesters[semesters.length - 1].sgpa);

        trendDifference = latest - previous;

        if (trendDifference > 0) {
            trend = "Improving";
        } else if (trendDifference < 0) {
            trend = "Declining";
        } else {
            trend = "Stable";
        }
    } else if (semesters.length === 1) {
        trend = "First semester";
    }

    trendElement.textContent = trend;

    // SEMESTER CHART

    chartElement.replaceChildren();

    if (semesters.length === 0) {
        chartElement.textContent = "No academic records available yet.";
    } else {
        semesters.slice(-6).forEach(function (semester) {
            const column = document.createElement("div");
            column.className = "chart-column";

            const value = Math.max(
                0,
                Math.min(100, Number(semester.sgpa) || 0)
            );

            const percentage = document.createElement("span");
            percentage.className = "chart-value";
            percentage.textContent = value.toFixed(1);

            const bar = document.createElement("div");
            bar.className = "chart-bar";
            bar.style.height = Math.max(value, 2) + "%";

            const label = document.createElement("small");
            label.textContent = "Sem " + semester.semester;

            column.appendChild(percentage);
            column.appendChild(bar);
            column.appendChild(label);

            chartElement.appendChild(column);
        });
    }

    // GROUP SUBJECTS

    const subjectGroups = {};

    semesters.forEach(function (semester) {
        if (!Array.isArray(semester.subjects)) return;

        semester.subjects.forEach(function (subject) {
            const name = String(subject.name || "").trim();

            if (!name) return;

            const key = name.toLowerCase();

            if (!subjectGroups[key]) {
                subjectGroups[key] = {
                    name: name,
                    total: 0,
                    count: 0
                };
            }

            subjectGroups[key].total += Number(subject.gradePoint) || 0;
            subjectGroups[key].count++;
        });
    });

    const subjectAverages = Object.values(subjectGroups).map(function (item) {
        return {
            name: item.name,
            average: item.total / item.count
        };
    });

    subjectAverages.sort(function (a, b) {
        return b.average - a.average;
    });

    // STRONGEST AND WEAKEST

    if (subjectAverages.length > 0) {
        topSubjectElement.textContent = subjectAverages[0].name;

        lowSubjectElement.textContent =
            subjectAverages[subjectAverages.length - 1].name;
    } else {
        topSubjectElement.textContent = "—";
        lowSubjectElement.textContent = "—";
    }

    // SUBJECT LIST

    subjectListElement.replaceChildren();

    if (subjectAverages.length === 0) {
        subjectListElement.textContent = "No subject data available yet.";
    } else {
        subjectAverages.forEach(function (subject) {
            const item = document.createElement("div");
            item.className = "analytics-subject-item";

            const details = document.createElement("div");
            details.className = "analytics-subject-details";

            const name = document.createElement("strong");
            name.textContent = subject.name;

            const average = document.createElement("span");
            average.textContent = subject.average.toFixed(2) + " / 100";

            const track = document.createElement("div");
            track.className = "analytics-progress-track";

            const fill = document.createElement("div");
            fill.className = "analytics-progress-fill";

            fill.style.width =
                Math.max(0, Math.min(100, subject.average)) + "%";

            details.appendChild(name);
            details.appendChild(average);

            track.appendChild(fill);

            item.appendChild(details);
            item.appendChild(track);

            subjectListElement.appendChild(item);
        });
    }

    // ACADEMIC INSIGHTS

    insightElement.replaceChildren();

    function addInsight(message) {
        const paragraph = document.createElement("p");
        paragraph.textContent = message;
        insightElement.appendChild(paragraph);
    }

    if (semesters.length === 0) {
        addInsight("Save your first semester results to start receiving academic insights.");
    } else {
        addInsight(
            "Your overall weighted academic average is " +
            overallAverage.toFixed(2) + " out of 100."
        );

        if (semesters.length >= 2) {
            if (trendDifference > 0) {
                addInsight(
                    "Your latest semester average increased by " +
                    trendDifference.toFixed(2) + " marks compared with the previous semester."
                );
            } else if (trendDifference < 0) {
                addInsight(
                    "Your latest semester average decreased by " +
                    Math.abs(trendDifference).toFixed(2) +
                    " marks compared with the previous semester."
                );
            } else {
                addInsight("Your latest semester average remained the same.");
            }
        } else {
            addInsight("Save another semester to compare your academic progress.");
        }

        if (subjectAverages.length > 0) {
            addInsight(
                "Your strongest subject is " +
                subjectAverages[0].name +
                " with " +
                subjectAverages[0].average.toFixed(2) + " marks."
            );

            if (subjectAverages.length > 1) {
                const weakest = subjectAverages[subjectAverages.length - 1];

                addInsight(
                    "Consider giving extra attention to " +
                    weakest.name +
                    ", currently averaging " +
                    weakest.average.toFixed(2) + " marks."
                );
            }
        }
    }

    window.scholarlyAnalytics = {
        semesters: semesters,
        overallAverage: overallAverage,
        totalSubjects: totalSubjects,
        subjectAverages: subjectAverages,
        trend: trend,
        trendDifference: trendDifference
    };

    console.log("Scholarly Analytics updated!");
}


/* =========================================
   17. LOAD SAVED SEMESTERS + DASHBOARD
========================================= */

async function loadSavedSemesters(user) {
    try {
        const snapshot = await db
            .collection("users")
            .doc(user.uid)
            .collection("semesters")
            .orderBy("semester")
            .get();

        let totalCredits = 0;
        let totalWeightedPoints = 0;
        let totalSubjects = 0;

        const semesters = [];

        snapshot.forEach(function (doc) {
            const data = doc.data();

            semesters.push(data);

            totalCredits += Number(data.totalCredits) || 0;
            totalWeightedPoints += Number(data.totalWeightedPoints) || 0;

            totalSubjects += Array.isArray(data.subjects)
                ? data.subjects.length
                : 0;
        });

        const overallAverage = totalCredits > 0
            ? totalWeightedPoints / totalCredits
            : 0;

        const latestSemester = semesters.length > 0
            ? semesters[semesters.length - 1]
            : null;

        renderAnalytics(semesters, overallAverage, totalSubjects);
        renderManagedSemesters(semesters);

        // ACADEMIC PERFORMANCE SUMMARY

        document.getElementById("overallCGPA").textContent =
            totalCredits > 0 ? overallAverage.toFixed(2) : "—";

        document.getElementById("latestSGPA").textContent =
            latestSemester
                ? Number(latestSemester.sgpa).toFixed(2)
                : "—";

        document.getElementById("totalAcademicSubjects").textContent =
            totalSubjects;

        document.getElementById("totalAcademicCredits").textContent =
            totalCredits;

        // DASHBOARD SUMMARY

        document.getElementById("dashboardCGPA").textContent =
            totalCredits > 0 ? overallAverage.toFixed(2) : "—";

        document.getElementById("dashboardSubjects").textContent =
            totalSubjects;

        document.getElementById("dashboardCredits").textContent =
            totalCredits;

        document.getElementById("dashboardLatestSemester").textContent =
            latestSemester
                ? "Semester " + latestSemester.semester
                : "—";

        document.getElementById("dashboardLatestAverage").textContent =
            latestSemester
                ? Number(latestSemester.sgpa).toFixed(2) + " / 100"
                : "No results saved";

        // OVERALL AVERAGE DETAILS

        const cgpaDetails = document.getElementById("cgpaDetails");

        cgpaDetails.textContent = totalCredits > 0
            ? "Overall weighted average: " +
              overallAverage.toFixed(2) +
              " / 100 across " +
              semesters.length +
              " saved semesters."
            : "No semester records saved yet.";

        // SEMESTER HISTORY

        const history = document.getElementById("semesterHistory");

        history.replaceChildren();

        if (semesters.length === 0) {
            history.textContent = "No saved semester results yet.";
        } else {
            semesters.forEach(function (data) {
                const item = document.createElement("div");
                item.className = "semester-history-item";

                const title = document.createElement("strong");
                title.textContent = "Semester " + data.semester;

                const details = document.createElement("p");

                details.textContent =
                    "Average: " +
                    Number(data.sgpa).toFixed(2) +
                    " / 100 | Credits: " +
                    data.totalCredits +
                    " | Subjects: " +
                    (Array.isArray(data.subjects) ? data.subjects.length : 0);

                item.appendChild(title);
                item.appendChild(details);

                history.appendChild(item);
            });
        }

        // DASHBOARD PROGRESS CHART

        const chart = document.getElementById("academicProgressChart");

        chart.replaceChildren();

        if (semesters.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "chart-empty";
            emptyMessage.textContent =
                "Your academic progress will appear here after saving your first semester.";

            chart.appendChild(emptyMessage);

        } else {
            semesters.slice(-6).forEach(function (data) {
                const column = document.createElement("div");
                column.className = "chart-column";

                const value = Number(data.sgpa) || 0;
                const safeValue = Math.max(0, Math.min(100, value));

                const percentage = document.createElement("span");
                percentage.className = "chart-value";
                percentage.textContent = safeValue.toFixed(1);

                const bar = document.createElement("div");
                bar.className = "chart-bar";
                bar.style.height = Math.max(safeValue, 2) + "%";

                const label = document.createElement("small");
                label.textContent = "Sem " + data.semester;

                column.appendChild(percentage);
                column.appendChild(bar);
                column.appendChild(label);

                chart.appendChild(column);
            });
        }

        // DASHBOARD RECENT ACTIVITY

        const activityList =
            document.getElementById("recentActivityList");

        activityList.replaceChildren();

        if (semesters.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "activity-empty";
            emptyMessage.textContent =
                "No academic activity yet. Save your first semester results to get started.";

            activityList.appendChild(emptyMessage);

        } else {
            semesters.slice().reverse().slice(0, 5).forEach(function (data) {
                const item = document.createElement("div");
                item.className = "activity-item";

                const icon = document.createElement("div");
                icon.className = "activity-icon";
                icon.textContent = "✓";

                const details = document.createElement("div");
                details.className = "activity-details";

                const title = document.createElement("strong");
                title.textContent =
                    "Semester " + data.semester + " results saved";

                const description = document.createElement("small");
                description.textContent =
                    "Average: " +
                    Number(data.sgpa).toFixed(2) +
                    " / 100 · " +
                    (Array.isArray(data.subjects) ? data.subjects.length : 0) +
                    " subjects";

                details.appendChild(title);
                details.appendChild(description);

                item.appendChild(icon);
                item.appendChild(details);

                activityList.appendChild(item);
            });
        }

        console.log("Saved semester records and dashboard updated!");

    } catch (error) {
        console.error("Error loading semester records:", error);
    }
}

// ==========================================
// SUBJECTS & SEMESTERS MANAGEMENT
// ==========================================

let managedSemesters = [];

function renderManagedSemesters(semesters) {

    managedSemesters = semesters;

    const semesterCount = document.getElementById("managedSemesterCount");
    const subjectCount = document.getElementById("managedSubjectCount");
    const creditCount = document.getElementById("managedCreditCount");
    const averageDisplay = document.getElementById("managedAverage");
    const semesterList = document.getElementById("managedSemesterList");
    const subjectSection = document.getElementById("managedSubjectSection");

    semesterList.replaceChildren();
    subjectSection.hidden = true;

    let totalCredits = 0;
    let totalWeightedPoints = 0;
    let totalSubjects = 0;

    semesters.forEach(function (semester) {
        totalCredits += Number(semester.totalCredits) || 0;
        totalWeightedPoints += Number(semester.totalWeightedPoints) || 0;

        totalSubjects += Array.isArray(semester.subjects)
            ? semester.subjects.length
            : 0;
    });

    semesterCount.textContent = semesters.length;
    subjectCount.textContent = totalSubjects;
    creditCount.textContent = totalCredits;

    averageDisplay.textContent = totalCredits > 0
        ? (totalWeightedPoints / totalCredits).toFixed(2) + "%"
        : "—";

    if (semesters.length === 0) {
        semesterList.textContent = "No semesters saved yet.";
        return;
    }

    semesters.forEach(function (semester) {
        const card = document.createElement("div");
        card.className = "semester-history-item";

        const title = document.createElement("strong");
        title.textContent = "Semester " + semester.semester;

        const details = document.createElement("p");
        details.textContent =
            "Average: " + Number(semester.sgpa).toFixed(2) +
            " / 100 | Credits: " + semester.totalCredits +
            " | Subjects: " +
            (Array.isArray(semester.subjects) ? semester.subjects.length : 0);

        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.className = "primary-button";
        viewButton.textContent = "View Subjects";

        viewButton.addEventListener("click", function () {
            renderManagedSubjects(semester);
        });

        card.appendChild(title);
        card.appendChild(details);
        card.appendChild(viewButton);

        semesterList.appendChild(card);
    });
}


// DISPLAY INDIVIDUAL SUBJECTS

function renderManagedSubjects(semester) {

    const subjectSection = document.getElementById("managedSubjectSection");
    const selectedTitle = document.getElementById("managedSelectedSemester");
    const subjectList = document.getElementById("managedSubjectList");

    subjectList.replaceChildren();

    selectedTitle.textContent =
        "Semester " + semester.semester + " Subjects";

    subjectSection.hidden = false;

    if (!Array.isArray(semester.subjects) || semester.subjects.length === 0) {
        subjectList.textContent = "No subjects recorded for this semester.";
        return;
    }

    semester.subjects.forEach(function (subject, index) {

        const item = document.createElement("div");
        item.className = "semester-history-item";

        const name = document.createElement("strong");
        name.textContent = subject.name || "Unnamed Subject";

        const details = document.createElement("p");
        details.textContent =
            "Marks: " + (Number(subject.gradePoint) || 0) +
            " / 100 | Credits: " + (Number(subject.credits) || 0);

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "primary-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", function () {
            openSubjectEditor(semester, index);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "secondary-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function () {
            deleteManagedSubject(semester, index);
        });

        item.appendChild(name);
        item.appendChild(details);
        item.appendChild(editButton);
        item.appendChild(deleteButton);

        subjectList.appendChild(item);
    });

    subjectSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// OPEN SUBJECT EDITOR

let editingSemester = null;
let editingSubjectIndex = null;

function openSubjectEditor(semester, index) {

    editingSemester = semester;
    editingSubjectIndex = index;

    const subject = semester.subjects[index];

    document.getElementById("editSubjectName").value = subject.name || "";
    document.getElementById("editSubjectMarks").value = subject.gradePoint;
    document.getElementById("editSubjectCredits").value = subject.credits;

    document.getElementById("subjectEditHeading").textContent =
        "Edit " + subject.name;

    document.getElementById("subjectEditForm").hidden = false;

    document.getElementById("subjectEditForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// CANCEL EDITING

document.getElementById("cancelSubjectEdit").addEventListener("click", function () {

    document.getElementById("subjectEditForm").hidden = true;

    editingSemester = null;
    editingSubjectIndex = null;
});


// SAVE SUBJECT CHANGES

document.getElementById("saveSubjectChanges").addEventListener("click", async function () {

    if (!editingSemester || editingSubjectIndex === null) return;

    const name = document.getElementById("editSubjectName").value.trim();
    const marksInput = document.getElementById("editSubjectMarks").value;
    const creditsInput = document.getElementById("editSubjectCredits").value;

    const marks = Number(marksInput);
    const credits = Number(creditsInput);

    if (!name || marksInput === "" || creditsInput === "" ||
        !Number.isFinite(marks) || !Number.isFinite(credits) ||
        marks < 0 || marks > 100 || credits <= 0) {

        alert("Enter a valid subject name, marks between 0 and 100, and credits above 0.");
        return;
    }

    const user = auth.currentUser;
    if (!user) {
        alert("Please log in first.");
        return;
    }

    const saveButton = document.getElementById("saveSubjectChanges");

    try {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        const updatedSubjects = [...editingSemester.subjects];

        updatedSubjects[editingSubjectIndex] = {
            name: name,
            gradePoint: marks,
            credits: credits
        };

        let totalCredits = 0;
        let totalWeightedPoints = 0;

        updatedSubjects.forEach(function (subject) {
            totalCredits += Number(subject.credits) || 0;
            totalWeightedPoints +=
                (Number(subject.credits) || 0) *
                (Number(subject.gradePoint) || 0);
        });

        const average = totalCredits > 0
            ? totalWeightedPoints / totalCredits
            : 0;

        const semesterRef = db.collection("users")
            .doc(user.uid)
            .collection("semesters")
            .doc("semester_" + editingSemester.semester);

        await semesterRef.update({
            subjects: updatedSubjects,
            totalCredits: totalCredits,
            totalWeightedPoints: totalWeightedPoints,
            sgpa: Number(average.toFixed(2)),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        const updatedSemester = {
            ...editingSemester,
            subjects: updatedSubjects,
            totalCredits: totalCredits,
            totalWeightedPoints: totalWeightedPoints,
            sgpa: Number(average.toFixed(2))
        };

        document.getElementById("subjectEditForm").hidden = true;

        editingSemester = null;
        editingSubjectIndex = null;

        await loadSavedSemesters(user);

        const refreshedSemester = managedSemesters.find(function (item) {
            return Number(item.semester) === Number(updatedSemester.semester);
        });

        if (refreshedSemester) {
            renderManagedSubjects(refreshedSemester);
        }

        alert("Subject updated successfully!");

    } catch (error) {
        console.error("Subject update error:", error);
        alert("Unable to update subject: " + error.message);

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});


// DELETE SUBJECT

async function deleteManagedSubject(semester, index) {

    const subject = semester.subjects[index];

    if (!confirm(
        "Are you sure you want to delete " + subject.name +
        " from Semester " + semester.semester + "?"
    )) {
        return;
    }

    const user = auth.currentUser;

    if (!user) {
        alert("Please log in first.");
        return;
    }

    try {
        const updatedSubjects = semester.subjects.filter(
            function (item, itemIndex) {
                return itemIndex !== index;
            }
        );

        let totalCredits = 0;
        let totalWeightedPoints = 0;

        updatedSubjects.forEach(function (item) {
            const credits = Number(item.credits) || 0;
            const marks = Number(item.gradePoint) || 0;

            totalCredits += credits;
            totalWeightedPoints += credits * marks;
        });

        const average = totalCredits > 0
            ? totalWeightedPoints / totalCredits
            : 0;

        const semesterRef = db.collection("users")
            .doc(user.uid)
            .collection("semesters")
            .doc("semester_" + semester.semester);

        await semesterRef.update({
            subjects: updatedSubjects,
            totalCredits: totalCredits,
            totalWeightedPoints: totalWeightedPoints,
            sgpa: Number(average.toFixed(2)),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        await loadSavedSemesters(user);

        const refreshedSemester = managedSemesters.find(function (item) {
            return Number(item.semester) === Number(semester.semester);
        });

        if (refreshedSemester) {
            renderManagedSubjects(refreshedSemester);
        }

        alert("Subject deleted successfully!");

    } catch (error) {
        console.error("Subject deletion error:", error);
        alert("Unable to delete subject: " + error.message);
    }
}


/* =========================================
   18. TARGET AVERAGE CALCULATOR
========================================= */

const targetAverageButton =
    document.getElementById("calculateTargetCGPA");

if (targetAverageButton) {
    targetAverageButton.addEventListener("click", async function () {
        const user = auth.currentUser;

        if (!user) {
            alert("Please log in first.");
            return;
        }

        const target = Number(
            document.getElementById("targetCGPA").value
        );

        const remaining = Number(
            document.getElementById("remainingSemesters").value
        );

        const resultBox =
            document.getElementById("targetCGPAResult");

        const requiredElement =
            document.getElementById("requiredSGPA");

        const messageElement =
            document.getElementById("targetMessage");

        if (
            !Number.isFinite(target) ||
            target <= 0 ||
            target > 100 ||
            !Number.isInteger(remaining) ||
            remaining < 1
        ) {
            alert(
                "Enter a target between 1 and 100 and at least 1 remaining semester."
            );
            return;
        }

        try {
            targetAverageButton.disabled = true;
            targetAverageButton.textContent = "Calculating...";

            const snapshot = await db
                .collection("users")
                .doc(user.uid)
                .collection("semesters")
                .get();

            let completedCredits = 0;
            let completedPoints = 0;
            let completedSemesters = 0;

            snapshot.forEach(function (doc) {
                const data = doc.data();

                completedCredits += Number(data.totalCredits) || 0;
                completedPoints += Number(data.totalWeightedPoints) || 0;

                completedSemesters++;
            });

            if (completedCredits <= 0 || completedSemesters === 0) {
                alert("Save at least one semester first.");
                return;
            }

            const averageSemesterCredits =
                completedCredits / completedSemesters;

            const futureCredits =
                averageSemesterCredits * remaining;

            const projectedTotalCredits =
                completedCredits + futureCredits;

            const requiredAverage =
                (
                    target * projectedTotalCredits -
                    completedPoints
                ) / futureCredits;

            resultBox.hidden = false;

            if (requiredAverage > 100) {
                requiredElement.textContent = "Not achievable";

                messageElement.textContent =
                    "You would need " +
                    requiredAverage.toFixed(2) +
                    " marks out of 100. This target is not achievable under the current credit estimate.";

            } else if (requiredAverage <= 0) {
                requiredElement.textContent = "Already achieved";

                messageElement.textContent =
                    "You have already achieved or exceeded your desired target under this projection.";

            } else {
                requiredElement.textContent =
                    requiredAverage.toFixed(2) + " / 100";

                messageElement.textContent =
                    "You need an average of " +
                    requiredAverage.toFixed(2) +
                    " marks in each remaining semester to reach " +
                    target.toFixed(2) +
                    ". Future semester credits are estimated using your previous semesters.";
            }

        } catch (error) {
            console.error("Target calculation error:", error);
            alert("Unable to calculate your target.");

        } finally {
            targetAverageButton.disabled = false;
            targetAverageButton.textContent =
                "Calculate Required Average";
        }
    });
}


/* =========================================
   19. QUICK GRADE CALCULATOR
========================================= */

const quickGradeRows =
    document.getElementById("quickGradeRows");

const addQuickGradeButton =
    document.getElementById("addQuickGrade");

const calculateQuickGradeButton =
    document.getElementById("calculateQuickGrade");

if (addQuickGradeButton) {
    addQuickGradeButton.addEventListener("click", function () {
        const row = document.createElement("div");

        row.className = "quick-grade-row";

        row.innerHTML = `
            <input type="text"
                   placeholder="Subject name"
                   class="quick-subject-name">

            <input type="number"
                   placeholder="Credits"
                   class="quick-subject-credit"
                   min="0.5"
                   step="0.5">

            <input type="number"
                   placeholder="Marks (0–100)"
                   class="quick-subject-marks"
                   min="0"
                   max="100"
                   step="0.1">
        `;

        quickGradeRows.appendChild(row);
    });
}

if (calculateQuickGradeButton) {
    calculateQuickGradeButton.addEventListener("click", function () {
        const rows =
            quickGradeRows.querySelectorAll(".quick-grade-row");

        let totalCredits = 0;
        let totalPoints = 0;
        let valid = true;

        rows.forEach(function (row) {
            const name =
                row.querySelector(".quick-subject-name").value.trim();

            const creditInput =
                row.querySelector(".quick-subject-credit");

            const marksInput =
                row.querySelector(".quick-subject-marks");

            const credits = Number(creditInput.value);
            const marks = Number(marksInput.value);

            if (
                !name ||
                creditInput.value === "" ||
                marksInput.value === "" ||
                !Number.isFinite(credits) ||
                !Number.isFinite(marks) ||
                credits <= 0 ||
                marks < 0 ||
                marks > 100
            ) {
                valid = false;
                return;
            }

            totalCredits += credits;
            totalPoints += credits * marks;
        });

        if (!valid || totalCredits === 0) {
            alert("Please enter valid subject names, credits and marks.");
            return;
        }

        const average = totalPoints / totalCredits;

        document.getElementById("quickGradeValue").textContent =
            average.toFixed(2) + " / 100";

        document.getElementById("quickGradeDetails").textContent =
            "Total credits: " + totalCredits;

        document.getElementById("quickGradeResult").hidden = false;
    });
}


/* =========================================
   20. EXPORT ACADEMIC REPORT
========================================= */

const exportReportButton =
    document.getElementById("exportAcademicReport");

if (exportReportButton) {
    exportReportButton.addEventListener("click", function () {
        const analytics = window.scholarlyAnalytics;

        if (!analytics || analytics.semesters.length === 0) {
            alert("Save at least one semester before exporting your report.");
            return;
        }

        const user = auth.currentUser;

        const studentName = user
            ? (user.displayName || user.email || "Student")
            : "Student";

        const reportDate = new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        const semesterRows = analytics.semesters.map(function (semester) {
            return `
                <tr>
                    <td>Semester ${semester.semester}</td>
                    <td>${Number(semester.sgpa).toFixed(2)} / 100</td>
                    <td>${Number(semester.totalCredits) || 0}</td>
                    <td>${Array.isArray(semester.subjects)
                        ? semester.subjects.length
                        : 0}</td>
                </tr>
            `;
        }).join("");

        const subjectRowsHTML = analytics.subjectAverages.map(function (subject) {
            return `
                <tr>
                    <td>${escapeReportText(subject.name)}</td>
                    <td>${subject.average.toFixed(2)} / 100</td>
                </tr>
            `;
        }).join("");

        const reportWindow = window.open("", "_blank");

        if (!reportWindow) {
            alert("Please allow pop-ups to export your academic report.");
            return;
        }

        reportWindow.document.write(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">

                <title>Scholarly - Academic Report</title>

                <style>
                    body {
                        font-family: Arial, sans-serif;
                        color: #25243a;
                        margin: 40px;
                        line-height: 1.5;
                    }

                    h1 {
                        color: #6553df;
                        margin-bottom: 5px;
                    }

                    h2 {
                        margin-top: 35px;
                        color: #343149;
                    }

                    .muted {
                        color: #77748a;
                    }

                    .summary {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 15px;
                        margin: 25px 0;
                    }

                    .summary div {
                        background: #f6f5ff;
                        padding: 18px;
                        border-radius: 10px;
                    }

                    .summary strong {
                        display: block;
                        font-size: 22px;
                        color: #6553df;
                        margin-top: 5px;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 15px;
                    }

                    th, td {
                        border: 1px solid #e5e3ed;
                        padding: 12px;
                        text-align: left;
                    }

                    th {
                        background: #f6f5ff;
                    }

                    .print-button {
                        background: #6553df;
                        color: white;
                        border: none;
                        padding: 12px 22px;
                        border-radius: 7px;
                        cursor: pointer;
                        margin-bottom: 25px;
                    }

                    @media print {
                        .print-button {
                            display: none;
                        }

                        body {
                            margin: 15px;
                        }
                    }
                </style>
            </head>

            <body>

                <button class="print-button" onclick="window.print()">
                    Print / Save as PDF
                </button>

                <h1>Scholarly</h1>
                <p class="muted">Academic Performance Report</p>

                <p><strong>Student:</strong> ${escapeReportText(studentName)}</p>
                <p><strong>Generated:</strong> ${reportDate}</p>

                <div class="summary">
                    <div>
                        Overall Average
                        <strong>${analytics.overallAverage.toFixed(2)} / 100</strong>
                    </div>

                    <div>
                        Semesters Completed
                        <strong>${analytics.semesters.length}</strong>
                    </div>

                    <div>
                        Subjects Analysed
                        <strong>${analytics.totalSubjects}</strong>
                    </div>

                    <div>
                        Performance Trend
                        <strong>${escapeReportText(analytics.trend)}</strong>
                    </div>
                </div>

                <h2>Semester Performance</h2>

                <table>
                    <thead>
                        <tr>
                            <th>Semester</th>
                            <th>Average</th>
                            <th>Credits</th>
                            <th>Subjects</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${semesterRows}
                    </tbody>
                </table>

                <h2>Subject Performance</h2>

                <table>
                    <thead>
                        <tr>
                            <th>Subject</th>
                            <th>Average Marks</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${subjectRowsHTML}
                    </tbody>
                </table>

                <p class="muted" style="margin-top:40px;">
                    Generated by Scholarly Academic Intelligence.
                </p>

            </body>
            </html>
        `);

        reportWindow.document.close();
    });
}


function escapeReportText(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


/* =========================================
   21. DATE
========================================= */

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });


/* =========================================
   22. INITIALIZATION
========================================= */

console.log("Scholarly initialized successfully!");


/* =========================================
   SCHOLARLY - GOOGLE CLASSROOM INTEGRATION
========================================= */


/* =========================================
   SCHOLARLY - GOOGLE CLASSROOM INTEGRATION
========================================= */

const CLASSROOM_CLIENT_ID =
    "654910239152-5lfaer46us9k227itorve7autb42srd2.apps.googleusercontent.com";

const CLASSROOM_SCOPES = [
    "https://www.googleapis.com/auth/classroom.courses.readonly",
    "https://www.googleapis.com/auth/classroom.coursework.me.readonly"
].join(" ");

let classroomToken = null;
let classroomTokenClient = null;


/* =========================================
   1. INITIALIZE GOOGLE CLASSROOM
========================================= */

function initializeClassroom() {

    const status = document.getElementById("classroomStatus");

    if (!window.google?.accounts?.oauth2) {
        if (status) {
            status.textContent =
                "Google services are still loading. Please refresh the page.";
        }

        console.error("Google Identity Services not loaded.");
        return;
    }

    classroomTokenClient =
        google.accounts.oauth2.initTokenClient({

            client_id: CLASSROOM_CLIENT_ID,

            scope: CLASSROOM_SCOPES,

            callback: async function (response) {

                if (response.error) {
                    console.error("Classroom authorization error:", response);

                    if (status) {
                        status.textContent =
                            "Connection failed: " + response.error;
                    }

                    return;
                }

                classroomToken = response.access_token;

                if (status) {
                    status.textContent =
                        "Google Classroom connected! Loading your data...";
                }

                const connectButton =
                    document.getElementById("connectClassroom");

                const refreshButton =
                    document.getElementById("refreshClassroom");

                if (connectButton) connectButton.hidden = true;
                if (refreshButton) refreshButton.hidden = false;

                await loadClassroomCourses();
            }
        });
}


/* =========================================
   2. CONNECT CLASSROOM ACCOUNT
========================================= */

const connectClassroomButton =
    document.getElementById("connectClassroom");

if (connectClassroomButton) {

    connectClassroomButton.addEventListener("click", function () {

        if (!classroomTokenClient) {
            initializeClassroom();
        }

        if (!classroomTokenClient) {
            return;
        }

        classroomTokenClient.requestAccessToken({
            prompt: "consent"
        });
    });
}


/* =========================================
   3. REFRESH CLASSROOM DATA
========================================= */

const refreshClassroomButton =
    document.getElementById("refreshClassroom");

if (refreshClassroomButton) {

    refreshClassroomButton.addEventListener("click", function () {

        if (!classroomTokenClient) {
            initializeClassroom();
        }

        if (classroomTokenClient) {
            classroomTokenClient.requestAccessToken({
                prompt: ""
            });
        }
    });
}


/* =========================================
   4. CLASSROOM API REQUEST
========================================= */

async function classroomRequest(url) {

    if (!classroomToken) {
        throw new Error("Please connect your Google Classroom account.");
    }

    const response = await fetch(url, {
        headers: {
            Authorization: "Bearer " + classroomToken
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error?.message ||
            "Google Classroom API request failed."
        );
    }

    return data;
}


async function loadCourseAssignments(course, container) {

    try {
        console.log("Loading coursework for:", course.name);

        const url =
            `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(course.id)}/courseWork`;

        const data = await classroomRequest(url);

        const assignments = data.courseWork || [];

        console.log("Assignments found:", assignments.length, assignments);

        if (assignments.length === 0) {
            const empty = document.createElement("div");
            empty.className = "insight-item";
            empty.textContent = `No assignments found in ${course.name}.`;
            container.appendChild(empty);
            return 0;
        }

        for (const assignment of assignments) {

            const card = document.createElement("div");
            card.className = "insight-item";

            const title = document.createElement("strong");
            title.textContent = assignment.title || "Untitled assignment";

            const courseName = document.createElement("small");
            courseName.textContent = course.name;

            const dueDate = document.createElement("small");

            if (assignment.dueDate) {
                const date = assignment.dueDate;
                dueDate.textContent =
                    `Due: ${date.day}/${date.month}/${date.year}`;
            } else {
                dueDate.textContent = "No due date";
            }

            const status = document.createElement("small");

            let submissionState = "UNKNOWN";
            let submission = null;

            try {
                const submissionUrl =
                    `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(course.id)}/courseWork/${encodeURIComponent(assignment.id)}/studentSubmissions?userId=me`;

                const submissionData =
                    await classroomRequest(submissionUrl);

                submission =
                    submissionData.studentSubmissions?.[0];

                const states = {
                    NEW: "Not submitted",
                    CREATED: "Assigned",
                    TURNED_IN: "Turned in",
                    RETURNED: "Returned by teacher",
                    RECLAIMED_BY_STUDENT: "Unsubmitted"
                };

                submissionState = submission?.state || "UNKNOWN";

                status.textContent = submission
                    ? "Status: " + (states[submissionState] || submissionState)
                    : "Status unavailable";

                if (submission?.assignedGrade !== undefined) {
                    const grade = document.createElement("small");
                    grade.textContent = "Grade: " + submission.assignedGrade;
                    card.appendChild(grade);
                }

            } catch (error) {
                console.error("Submission error:", error);
                status.textContent = "Status unavailable";
            }

            // Calculate overdue status
            let isOverdue = false;

            if (assignment.dueDate) {
                const date = assignment.dueDate;

                const due = new Date(
                    date.year,
                    date.month - 1,
                    date.day,
                    23, 59, 59
                );

                const submitted =
                    submissionState === "TURNED_IN" ||
                    submissionState === "RETURNED";

                isOverdue =
                    !submitted && new Date() > due;
            }

            // Save assignment for statistics
            window.scholarlyAssignments =
                window.scholarlyAssignments || [];

            window.scholarlyAssignments.push({
                id: assignment.id,
                title: assignment.title || "Untitled assignment",
                courseName: course.name,
                state: submissionState,
                isOverdue: isOverdue,
                dueDate: assignment.dueDate || null,
                assignedGrade: submission?.assignedGrade
            });

            card.append(title, courseName, dueDate, status);
            container.appendChild(card);
        }

        // Update statistics
        if (typeof updateAssignmentStatistics === "function") {
            updateAssignmentStatistics();
        }

        return assignments.length;

    } catch (error) {
        console.error("Assignment loading error:", course.name, error);

        const errorItem = document.createElement("div");
        errorItem.className = "insight-item";
        errorItem.textContent =
            `Unable to load assignments for ${course.name}: ${error.message}`;

        container.appendChild(errorItem);

        return 0;
    }
}




/* =========================================
   5. LOAD ALL ACTIVE COURSES
========================================= */

async function loadClassroomCourses() {

    const coursesContainer =
        document.getElementById("classroomCourses");

    const assignmentsContainer =
        document.getElementById("classroomAssignments");

    const status =
        document.getElementById("classroomStatus");

    if (!coursesContainer || !assignmentsContainer) {
        console.error("Classroom HTML containers are missing.");
        return;
    }

    coursesContainer.replaceChildren();
    assignmentsContainer.replaceChildren();
   window.scholarlyAssignments = [];

    coursesContainer.textContent = "Loading your courses...";
    assignmentsContainer.textContent = "Loading assignments...";

    try {

        let courses = [];
        let nextPageToken = null;

        // Fetch all active courses, including additional pages.

        do {

            let url =
                "https://classroom.googleapis.com/v1/courses" +
                "?courseStates=ACTIVE&pageSize=100";

            if (nextPageToken) {
                url += "&pageToken=" +
                    encodeURIComponent(nextPageToken);
            }

            const data = await classroomRequest(url);

            courses = courses.concat(data.courses || []);

            nextPageToken = data.nextPageToken || null;

        } while (nextPageToken);


        coursesContainer.replaceChildren();
        assignmentsContainer.replaceChildren();

        if (courses.length === 0) {

            coursesContainer.textContent =
                "No active Google Classroom courses found.";

            assignmentsContainer.textContent =
                "No assignments available.";

            if (status) {
                status.textContent =
                    "Connected, but no active courses were found.";
            }

            return;
        }


        let totalAssignments = 0;

        // Display courses and load their assignments.

        for (const course of courses) {

            const courseCard = document.createElement("div");
            courseCard.className = "insight-item";

            const courseName = document.createElement("strong");
            courseName.textContent =
                course.name || "Untitled course";

            const courseSection = document.createElement("small");
            courseSection.textContent =
                course.section || "Google Classroom course";

            courseCard.append(courseName, courseSection);

            coursesContainer.appendChild(courseCard);


            const assignmentCount =
                await loadCourseAssignments(
                    course,
                    assignmentsContainer
                );

            totalAssignments += assignmentCount;
        }


        if (totalAssignments === 0) {
            assignmentsContainer.textContent =
                "No assignments found in your active courses.";
        }
       console.log(
    "SAVED ASSIGNMENTS:",
    window.scholarlyAssignments
);

console.log(
    "ASSIGNMENT COUNT:",
    window.scholarlyAssignments.length
);

updateAssignmentStatistics();

        if (status) {
            status.textContent =
                "Classroom connected successfully! " +
                courses.length + " courses and " +
                totalAssignments + " assignments loaded.";
        }

        console.log("CLASSROOM COURSES:", courses);
        console.log("TOTAL ASSIGNMENTS:", totalAssignments);

    } catch (error) {

        console.error("Classroom loading error:", error);

        coursesContainer.textContent =
            "Could not load courses: " + error.message;

        assignmentsContainer.textContent =
            "Unable to load assignments.";

        if (status) {
            status.textContent =
                "Classroom error: " + error.message;
        }
    }
}


/* =========================================
  
/* =========================================
  
/* =========================================
   SCHOLARLY - ASSIGNMENT MANAGEMENT
========================================= */

// Store imported assignments
window.scholarlyAssignments =
    window.scholarlyAssignments || [];

// Remember course semester selections
window.scholarlyCourseSemesters =
    window.scholarlyCourseSemesters || JSON.parse(
        localStorage.getItem("scholarlyCourseSemesters") || "{}"
    );


/* =========================================
   UPDATE ASSIGNMENT STATISTICS
========================================= */

function updateAssignmentStatistics() {

    const assignments = window.scholarlyAssignments;

    const total = assignments.length;

    const submitted = assignments.filter(a =>
        a.state === "TURNED_IN" ||
        a.state === "RETURNED"
    ).length;

    const overdue = assignments.filter(a =>
        a.isOverdue
    ).length;

    const pending = assignments.filter(a =>
        !["TURNED_IN", "RETURNED"].includes(a.state) &&
        !a.isOverdue
    ).length;

    document.getElementById("totalAssignments").textContent = total;
    document.getElementById("pendingAssignments").textContent = pending;
    document.getElementById("submittedAssignments").textContent = submitted;
    document.getElementById("overdueAssignments").textContent = overdue;
}


/* =========================================
   FILTER ASSIGNMENTS BY SEMESTER
========================================= */

/* =========================================
   INITIALIZE SEMESTER FILTER
========================================= */
/* =========================================
  
/* =========================================
   ASSIGNMENT COURSE CATEGORIES
========================================= */


/* =========================================
   7. INITIALIZE CLASSROOM WHEN PAGE LOADS
========================================= */

window.addEventListener("load", function () {

    initializeClassroom();

});


/* =========================================
   SCHOLARLY - STUDY LOCK TIMER
========================================= */

(function () {

    const timerDisplay = document.getElementById("focusTimerDisplay");
    const status = document.getElementById("focusStatus");
    const durationSelect = document.getElementById("focusDuration");
    const progressRing = document.getElementById("focusProgressRing");

    const startButton = document.getElementById("startFocus");
    const pauseButton = document.getElementById("pauseFocus");
    const endButton = document.getElementById("endFocus");

    const sessionsDisplay = document.getElementById("focusSessions");
    const totalTimeDisplay = document.getElementById("focusTotalTime");

    // Stop if the Study Lock HTML is unavailable
    if (!timerDisplay || !progressRing || !startButton) {
        return;
    }

    const STORAGE_KEY = "scholarlyFocusStats";
    const CIRCUMFERENCE = 2 * Math.PI * 115;

    let timerInterval = null;
    let endTime = null;
    let remainingMilliseconds = 0;
    let totalDuration = 0;
    let isPaused = false;

    // Load saved statistics
    let focusStats = {
        sessions: 0,
        totalMinutes: 0
    };

    try {
        const savedStats = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (savedStats) {
            focusStats.sessions = savedStats.sessions || 0;
            focusStats.totalMinutes = savedStats.totalMinutes || 0;
        }
    } catch (error) {
        console.log("Could not load focus statistics.");
    }

    function saveStats() {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(focusStats)
        );
    }

    function updateStats() {
        sessionsDisplay.textContent = focusStats.sessions;
        totalTimeDisplay.textContent =
            focusStats.totalMinutes + " min";
    }

    function formatTime(milliseconds) {
        const seconds = Math.ceil(milliseconds / 1000);

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return (
            String(minutes).padStart(2, "0") +
            ":" +
            String(remainingSeconds).padStart(2, "0")
        );
    }

    function updateTimer() {
        remainingMilliseconds = Math.max(
            0,
            endTime - Date.now()
        );

        timerDisplay.textContent =
            formatTime(remainingMilliseconds);

        const progress =
            1 - (remainingMilliseconds / totalDuration);

        progressRing.style.strokeDasharray = CIRCUMFERENCE;

        progressRing.style.strokeDashoffset =
            CIRCUMFERENCE * progress;

        if (remainingMilliseconds <= 0) {
            completeSession();
        }
    }

    function startTimer() {
        totalDuration =
            Number(durationSelect.value) * 60 * 1000;

        remainingMilliseconds = totalDuration;

        endTime = Date.now() + remainingMilliseconds;

        isPaused = false;

        durationSelect.disabled = true;

        startButton.disabled = true;
        pauseButton.disabled = false;
        pauseButton.textContent = "Pause";
        endButton.disabled = false;

        status.textContent = "FOCUS IN PROGRESS";

        updateTimer();

        timerInterval = setInterval(updateTimer, 250);
    }

    function pauseTimer() {
        if (!isPaused) {

            remainingMilliseconds = Math.max(
                0,
                endTime - Date.now()
            );

            clearInterval(timerInterval);
            timerInterval = null;

            isPaused = true;

            pauseButton.textContent = "Resume";
            status.textContent = "SESSION PAUSED";

            updateTimer();

        } else {

            endTime = Date.now() + remainingMilliseconds;

            isPaused = false;

            pauseButton.textContent = "Pause";
            status.textContent = "FOCUS IN PROGRESS";

            timerInterval = setInterval(updateTimer, 250);
        }
    }

    function completeSession() {
        clearInterval(timerInterval);
        timerInterval = null;

        remainingMilliseconds = 0;

        timerDisplay.textContent = "00:00";

        progressRing.style.strokeDashoffset = CIRCUMFERENCE;

        focusStats.sessions++;

        focusStats.totalMinutes +=
            Math.round(totalDuration / 60000);

        saveStats();
        updateStats();

        status.textContent = "SESSION COMPLETED!";

        resetControls();
    }

    function endTimer() {
        clearInterval(timerInterval);
        timerInterval = null;

        remainingMilliseconds = 0;

        timerDisplay.textContent =
            formatTime(Number(durationSelect.value) * 60000);

        progressRing.style.strokeDashoffset = 0;

        status.textContent = "SESSION ENDED";

        resetControls();
    }

    function resetControls() {
        isPaused = false;

        startButton.disabled = false;
        pauseButton.disabled = true;
        pauseButton.textContent = "Pause";
        endButton.disabled = true;

        durationSelect.disabled = false;
    }

    function resetTimerDisplay() {
        const duration =
            Number(durationSelect.value) * 60 * 1000;

        timerDisplay.textContent = formatTime(duration);

        progressRing.style.strokeDashoffset = 0;

        status.textContent = "READY TO FOCUS";
    }

    startButton.addEventListener("click", startTimer);

    pauseButton.addEventListener("click", pauseTimer);

    endButton.addEventListener("click", endTimer);

    durationSelect.addEventListener(
        "change",
        resetTimerDisplay
    );

    // Initial setup
    progressRing.style.strokeDasharray = CIRCUMFERENCE;

    updateStats();
    resetTimerDisplay();

})();
