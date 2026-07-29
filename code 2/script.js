const STORAGE_KEY = 'innovatex-event-state';

function getState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  const seed = {
    admin: { username: 'admin', password: 'Admin@2026' },
    teachers: [],
    students: [],
    announcements: [
      'Registration opens on 10th August.',
      'Faculty review sessions begin this week.',
      'Final round will be hosted on campus.'
    ],
    eventDetails: {
      title: 'InnovateX 2026',
      date: '12 September 2026',
      venue: 'Main Auditorium, Green Valley College',
      competition: 'Hackathon + Innovation Pitch + Cultural Showcase'
    }
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderLandingPage() {
  const state = getState();
  document.getElementById('event-summary').innerHTML = `
    <li><strong>${state.eventDetails.title}</strong></li>
    <li>Date: ${state.eventDetails.date}</li>
    <li>Venue: ${state.eventDetails.venue}</li>
  `;
  const announcementList = document.getElementById('announcement-list');
  if (announcementList) {
    announcementList.innerHTML = state.announcements.map(item => `<li>${item}</li>`).join('');
  }
  const competitionDetails = document.getElementById('competition-details');
  if (competitionDetails) {
    competitionDetails.textContent = state.eventDetails.competition;
  }
}

function getCaptchaText() {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function setCaptcha(inputId) {
  const captcha = getCaptchaText();
  const box = document.getElementById(inputId);
  if (box) box.textContent = captcha;
  return captcha;
}

function showMessage(element, text, type) {
  if (!element) return;
  element.textContent = text;
  element.className = `message ${type} show`;
}

function initAuthPage(pageType) {
  const form = document.querySelector('form');
  const message = document.querySelector('.message');
  const captchaField = document.getElementById('captcha-input');
  const captchaBox = document.getElementById('captcha-box');

  let currentCaptcha = setCaptcha('captcha-box');

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const state = getState();
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value.trim();
      const captchaAnswer = document.getElementById('captcha-input').value.trim().toUpperCase();

      if (captchaAnswer !== currentCaptcha) {
        showMessage(message, 'Captcha verification failed. Please try again.', 'error');
        currentCaptcha = setCaptcha('captcha-box');
        captchaField.value = '';
        return;
      }

      if (pageType === 'teacher') {
        const teacher = state.teachers.find(item => item.username === username && item.password === password);
        if (!teacher) {
          showMessage(message, 'Teacher credentials are invalid.', 'error');
          currentCaptcha = setCaptcha('captcha-box');
          captchaField.value = '';
          return;
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        sessionStorage.setItem('pendingOtp', otp);
        sessionStorage.setItem('pendingRole', 'teacher');
        sessionStorage.setItem('pendingUser', teacher.username);
        showMessage(message, `OTP sent to ${teacher.email}. Enter ${otp} to continue.`, 'success');
        form.querySelector('button').textContent = 'Verify OTP';
        form.dataset.otpPending = 'true';
        document.getElementById('otp-block').style.display = 'block';
      }

      if (pageType === 'student') {
        const student = state.students.find(item => item.username === username && item.password === password);
        if (!student) {
          showMessage(message, 'Student credentials are invalid.', 'error');
          currentCaptcha = setCaptcha('captcha-box');
          captchaField.value = '';
          return;
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        sessionStorage.setItem('pendingOtp', otp);
        sessionStorage.setItem('pendingRole', 'student');
        sessionStorage.setItem('pendingUser', student.username);
        showMessage(message, `OTP sent to ${student.email}. Enter ${otp} to continue.`, 'success');
        form.querySelector('button').textContent = 'Verify OTP';
        form.dataset.otpPending = 'true';
        document.getElementById('otp-block').style.display = 'block';
      }
    });
  }

  const otpInput = document.getElementById('otp-input');
  if (otpInput) {
    otpInput.addEventListener('change', function () {
      const otp = otpInput.value.trim();
      if (otp.length === 6) {
        const pendingOtp = sessionStorage.getItem('pendingOtp');
        if (otp === pendingOtp) {
          const role = sessionStorage.getItem('pendingRole');
          const user = sessionStorage.getItem('pendingUser');
          sessionStorage.setItem('activeUser', JSON.stringify({ role, user }));
          window.location.href = role === 'teacher' ? 'teacher-dashboard.html' : 'student-dashboard.html';
        } else {
          showMessage(message, 'OTP is incorrect. Please try again.', 'error');
        }
      }
    });
  }
}

function initAdminPage() {
  const state = getState();
  const form = document.getElementById('create-teacher-form');
  const teacherList = document.getElementById('teacher-list');
  const message = document.getElementById('admin-message');
  const adminUsername = document.getElementById('admin-username');
  const adminPassword = document.getElementById('admin-password');
  const loginForm = document.getElementById('admin-login-form');
  const dashboard = document.getElementById('admin-dashboard');

  function renderTeachers() {
    if (!teacherList) return;
    teacherList.innerHTML = state.teachers.length
      ? state.teachers.map((teacher, index) => `
        <tr>
          <td>${teacher.teacherId}</td>
          <td>${teacher.name}</td>
          <td>${teacher.email}</td>
          <td>${teacher.username}</td>
          <td>${teacher.password}</td>
          <td><button class="secondary" type="button" onclick="removeTeacher(${index})">Remove</button></td>
        </tr>
      `).join('')
      : '<tr><td colspan="6">No teacher accounts yet.</td></tr>';
  }

  window.removeTeacher = function (index) {
    state.teachers.splice(index, 1);
    saveState(state);
    renderTeachers();
    showMessage(message, 'Teacher account removed.', 'success');
  };

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const newTeacher = {
        teacherId: document.getElementById('teacher-id').value.trim() || `TCH${String(state.teachers.length + 1).padStart(3, '0')}`,
        name: document.getElementById('teacher-name').value.trim(),
        email: document.getElementById('teacher-email').value.trim(),
        username: document.getElementById('teacher-username').value.trim(),
        password: document.getElementById('teacher-password').value.trim() || `Teach@${Math.floor(1000 + Math.random() * 9000)}`
      };
      state.teachers.push(newTeacher);
      saveState(state);
      renderTeachers();
      form.reset();
      showMessage(message, `Teacher account created: ${newTeacher.teacherId}`, 'success');
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (adminUsername.value === state.admin.username && adminPassword.value === state.admin.password) {
        sessionStorage.setItem('activeUser', JSON.stringify({ role: 'admin', user: state.admin.username }));
        dashboard.style.display = 'block';
        loginForm.style.display = 'none';
        showMessage(message, 'Admin access granted.', 'success');
        renderTeachers();
      } else {
        showMessage(message, 'Admin login failed.', 'error');
      }
    });
  }

  if (dashboard) {
    const activeUser = sessionStorage.getItem('activeUser');
    if (activeUser && JSON.parse(activeUser).role === 'admin') {
      dashboard.style.display = 'block';
      if (loginForm) loginForm.style.display = 'none';
      renderTeachers();
    }
  }
}

function initTeacherDashboard() {
  const state = getState();
  const activeUser = JSON.parse(sessionStorage.getItem('activeUser') || 'null');
  if (!activeUser || activeUser.role !== 'teacher') {
    window.location.href = 'teacher-login.html';
    return;
  }

  document.getElementById('teacher-name').textContent = activeUser.user;
  const announcementForm = document.getElementById('announcement-form');
  const competitionForm = document.getElementById('competition-form');
  const eventForm = document.getElementById('event-form');
  const emailForm = document.getElementById('mass-email-form');
  const status = document.getElementById('teacher-status');

  if (announcementForm) {
    announcementForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const value = document.getElementById('announcement-input').value.trim();
      state.announcements.unshift(value);
      saveState(state);
      renderLandingPage();
      showMessage(status, 'Announcement published successfully.', 'success');
      announcementForm.reset();
    });
  }

  if (competitionForm) {
    competitionForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const value = document.getElementById('competition-input').value.trim();
      state.eventDetails.competition = value;
      saveState(state);
      renderLandingPage();
      showMessage(status, 'Competition details updated.', 'success');
      competitionForm.reset();
    });
  }

  if (eventForm) {
    eventForm.addEventListener('submit', function (event) {
      event.preventDefault();
      state.eventDetails.title = document.getElementById('event-title').value.trim() || state.eventDetails.title;
      state.eventDetails.date = document.getElementById('event-date').value.trim() || state.eventDetails.date;
      state.eventDetails.venue = document.getElementById('event-venue').value.trim() || state.eventDetails.venue;
      saveState(state);
      renderLandingPage();
      showMessage(status, 'Event information updated.', 'success');
      eventForm.reset();
    });
  }

  if (emailForm) {
    emailForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const count = state.students.length;
      const subject = document.getElementById('email-subject').value.trim();
      const body = document.getElementById('email-body').value.trim();
      if (!subject || !body) {
        showMessage(status, 'Please fill both subject and message.', 'error');
        return;
      }
      saveState(state);
      showMessage(status, `Mass email prepared for ${count} participants.`, 'success');
      emailForm.reset();
    });
  }
}

function initStudentDashboard() {
  const state = getState();
  const activeUser = JSON.parse(sessionStorage.getItem('activeUser') || 'null');
  if (!activeUser || activeUser.role !== 'student') {
    window.location.href = 'student-login.html';
    return;
  }

  const student = state.students.find(item => item.username === activeUser.user);
  if (student) {
    document.getElementById('student-name').textContent = student.name;
    document.getElementById('student-id').textContent = student.username;
  }

  const participateBtn = document.getElementById('participate-btn');
  const certificateBtn = document.getElementById('certificate-btn');
  const status = document.getElementById('student-status');

  if (participateBtn) {
    participateBtn.addEventListener('click', function () {
      if (!student.registrations) student.registrations = 0;
      student.registrations += 1;
      saveState(state);
      showMessage(status, 'You are now registered for the event.', 'success');
    });
  }

  if (certificateBtn) {
    certificateBtn.addEventListener('click', function () {
      const certificate = `CERTIFICATE OF PARTICIPATION\n\nThis certificate is awarded to ${student.name} for participating in InnovateX 2026.\nIssued by Green Valley College.`;
      const blob = new Blob([certificate], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${student.username}-certificate.txt`;
      a.click();
      URL.revokeObjectURL(url);
      showMessage(status, 'Certificate downloaded successfully.', 'success');
    });
  }
}

function initStudentRegistration() {
  const state = getState();
  const form = document.getElementById('student-reg-form');
  const message = document.getElementById('student-message');
  const captchaField = document.getElementById('captcha-input');
  const captchaBox = document.getElementById('captcha-box');
  let currentCaptcha = setCaptcha('captcha-box');

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const captchaAnswer = captchaField.value.trim().toUpperCase();
      if (captchaAnswer !== currentCaptcha) {
        showMessage(message, 'Captcha verification failed.', 'error');
        currentCaptcha = setCaptcha('captcha-box');
        captchaField.value = '';
        return;
      }

      const student = {
        username: document.getElementById('student-username').value.trim(),
        password: document.getElementById('student-password').value.trim(),
        name: document.getElementById('student-name').value.trim(),
        email: document.getElementById('student-email').value.trim(),
        mobile: document.getElementById('student-mobile').value.trim(),
        registrations: 0
      };
      state.students.push(student);
      saveState(state);
      const confirmation = `Hello ${student.name},\nYour registration is successful. A welcome email has been sent. Further details will follow shortly.`;
      showMessage(message, confirmation, 'success');
      form.reset();
      currentCaptcha = setCaptcha('captcha-box');
    });
  }
}

document.addEventListener('DOMContentLoaded', function () {
  const body = document.body;
  if (body.dataset.page === 'landing') renderLandingPage();
  if (body.dataset.page === 'admin') initAdminPage();
  if (body.dataset.page === 'teacher-login') initAuthPage('teacher');
  if (body.dataset.page === 'teacher-dashboard') initTeacherDashboard();
  if (body.dataset.page === 'student-login') {
    initAuthPage('student');
    initStudentRegistration();
  }
  if (body.dataset.page === 'student-dashboard') initStudentDashboard();
});
