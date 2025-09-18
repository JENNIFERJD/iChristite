
(function(){
  'use strict';
  
  // Check if this is a candidate link FIRST - before any admin code runs
  const params = new URLSearchParams(location.search);
  const tokenParam = params.get('token');
  
  if(tokenParam) {
    // This is a candidate link - load candidate portal immediately
    loadCandidatePortal(tokenParam);
    return; // Exit here, don't load admin portal
  }
  
  // If no token, proceed with admin portal
  loadAdminPortal();
  
  function loadCandidatePortal(token) {
    const LOGO_URL = 'https://i.postimg.cc/yNJDsbkX/Screenshot-2025-09-12-172843.png';
    
    // Load interview array from localStorage
    const raw = localStorage.getItem('interview_' + token);
    if(!raw) {
      document.body.innerHTML = `<div style="font-family:Inter,Arial,sans-serif;padding:28px;text-align:center"><h2>Invalid or expired interview link</h2><p>Please contact the administrator for a valid link.</p></div>`;
      return;
    }
    
    const arr = JSON.parse(raw); // [intro, q1, q2, ...]
    
    // Replace entire page with candidate UI
    document.body.innerHTML = `
      <div style="font-family:Inter,Arial,sans-serif;background:#f8f9fb;min-height:100vh;margin:0;padding:0">
        <!-- Header -->
        <div style="background:linear-gradient(135deg, #111827, #374151);color:white;padding:20px;box-shadow:0 4px 12px rgba(0,0,0,0.1)">
          <div style="max-width:900px;margin:0 auto;display:flex;align-items:center;gap:16px">
            ${LOGO_URL ? `<img src="${LOGO_URL}" style="height:48px;border-radius:8px">` : `<div style="background:white;color:#111827;padding:8px 12px;border-radius:8px;font-weight:800;font-size:18px">CC</div>`}
            <div>
              <h1 style="margin:0;font-size:24px;font-weight:700">Video Interview</h1>
              <div style="color:#d1d5db;font-size:14px;margin-top:2px">${new Date().toLocaleDateString()}</div>
            </div>
            <div style="margin-left:auto">
              <div id="overall-progress" style="background:rgba(255,255,255,0.2);height:8px;width:200px;border-radius:4px;overflow:hidden">
                <div id="overall-progress-bar" style="background:#10b981;height:100%;width:0%;transition:width 0.5s ease"></div>
              </div>
              <div style="text-align:right;color:#d1d5db;font-size:12px;margin-top:4px">
                <span id="progress-text">Getting started...</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Main Content -->
        <div style="max-width:900px;margin:0 auto;padding:20px">
          <div id="candidate-content"></div>
        </div>
      </div>
    `;
    
    const content = document.getElementById('candidate-content');
    const overallProgressBar = document.getElementById('overall-progress-bar');
    const progressText = document.getElementById('progress-text');

    // Add enhanced styles for candidate portal
    const style = document.createElement('style');
    style.textContent = `
      .interview-card {
        background: white;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        border: 1px solid #e5e7eb;
        margin-bottom: 24px;
      }
      
      .question-title {
        font-size: 22px;
        font-weight: 700;
        margin-bottom: 16px;
        color: #111827;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .btn {
        background: linear-gradient(135deg, #111827, #374151);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        border: none;
        cursor: pointer;
        font-weight: 600;
        font-size: 14px;
        transition: all 0.3s ease;
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      
      .btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 16px rgba(0,0,0,0.2);
      }
      
      .btn:active {
        transform: translateY(0);
      }
      
      .btn-large {
        padding: 16px 32px;
        font-size: 16px;
        border-radius: 10px;
      }
      
      .status-indicator {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 14px;
        font-weight: 600;
      }
      
      .status-waiting {
        background: #fef3c7;
        color: #92400e;
      }
      
      .status-recording {
        background: #fecaca;
        color: #dc2626;
        animation: pulse 1.5s infinite;
      }
      
      .status-completed {
        background: #d1fae5;
        color: #065f46;
      }
      
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      
      .progress-container {
        background: #f3f4f6;
        height: 12px;
        border-radius: 6px;
        overflow: hidden;
        margin: 16px 0;
        position: relative;
      }
      
      .progress-bar {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #059669);
        border-radius: 6px;
        transition: width 0.3s ease;
        position: relative;
      }
      
      .progress-bar.recording {
        background: linear-gradient(90deg, #ef4444, #dc2626);
        animation: progressShine 2s infinite;
      }
      
      @keyframes progressShine {
        0% { box-shadow: inset 0 0 10px rgba(255,255,255,0.3); }
        50% { box-shadow: inset 0 0 20px rgba(255,255,255,0.6); }
        100% { box-shadow: inset 0 0 10px rgba(255,255,255,0.3); }
      }
      
      .countdown-circle {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: #111827;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        font-weight: 700;
        margin: 0 auto 16px;
        animation: countdownPulse 1s infinite;
      }
      
      @keyframes countdownPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
      }
      
      .video-container {
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        margin-bottom: 20px;
        position: relative;
      }
      
      .video-container iframe {
        border: 0;
        border-radius: 12px;
      }
      
      .recording-preview {
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        border: 3px solid #10b981;
      }
      
      .completion-card {
        text-align: center;
        padding: 40px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        border-radius: 16px;
        box-shadow: 0 8px 24px rgba(16,185,129,0.3);
      }
    `;
    document.head.appendChild(style);

    // Convert URL to embed format with autoplay
    function convertToEmbedUrl(url, autoplay = false){
      if(!url) return null;
      url = url.trim();
      
      // YouTube with autoplay and hidden controls
      const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/))([A-Za-z0-9_-]{11})/);
      if(yt && yt[1]) {
        const params = autoplay ? '?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0' : '?controls=1&modestbranding=1&rel=0';
        return `https://www.youtube.com/embed/${yt[1]}${params}`;
      }
      
      // Drive
      const dm = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if(dm && dm[1]) return `https://drive.google.com/file/d/${dm[1]}/preview`;
      const dp = url.match(/id=([a-zA-Z0-9_-]+)/);
      if(dp && dp[1]) return `https://drive.google.com/file/d/${dp[1]}/preview`;
      if(url.includes('/preview')) return url;
      return url;
    }


    // Uploads recorded video to your backend API
function uploadRecording(blob, token, questionIndex, questionText, duration) {
  const tokentest = 'CrCF08AV1am6ZwNWecPuCTVLcteLEPuJ'; //commnet this line after completly connecting with backend active interview in backend
  const url = `http://localhost:8080/api/recordings/upload/${tokentest}`;
  const form = new FormData();
  form.append('recording', blob, `recording_q${questionIndex}.webm`);
  form.append('questionIndex', questionIndex);
  form.append('questionText', questionText);
  form.append('duration', duration);

  fetch(url, {
    method: 'POST',
    body: form
  })
    .then(res => res.json())
    .then(data => {
      // Optionally show upload status to candidate
      console.log('Upload successful:', data);
      // Store drive link for admin dashboard
      saveRecordingMeta(token, questionIndex, data.link, data.fileId);
    })
    .catch(error => {
      console.error('Upload failed:', error);
    });
}

// Save uploaded link to localStorage for the admin dashboard
function saveRecordingMeta(token, questionIndex, link, fileId) {
  const key = `recordings_${token}`;
  const recordings = JSON.parse(localStorage.getItem(key)) || {};
  recordings[questionIndex] = { link, fileId };
  localStorage.setItem(key, JSON.stringify(recordings));
}




    async function createCandidateUI(arr){
      const introUrl = arr[0];
      if(introUrl){
        const introBlock = document.createElement('div');
        introBlock.className = 'interview-card';
        introBlock.innerHTML = `
          <div class="question-title">
            <span style="background:#10b981;color:white;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px">▶</span>
            Welcome to Your Interview
          </div>
          <div class="video-container" style="margin-bottom:20px">
            <iframe id="intro-frame" src="${convertToEmbedUrl(introUrl, true)}" width="100%" height="400"></iframe>
          </div>
          <div style="text-align:center;padding:20px;background:#f8f9fa;border-radius:8px;margin-bottom:20px">
            <p style="color:#6b7280;margin:0 0 16px 0;font-size:16px">Please watch the introduction video to understand the interview process.</p>
            
          </div>
          <div style="text-align:center">
            <button id="start-interview" class="btn btn-large">🚀 Start Interview Now</button>
          </div>
        `;
        content.appendChild(introBlock);

        content.appendChild(introBlock);

// ─── ► NEW: enable Start button only after video ends ◄ ───
if (introUrl.includes('youtube')) {          // simple guard; skip for Drive links
  // Load YouTube IFrame API once
  if (!window.YT) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  // Wait until API is ready, then attach listener
  window.onYouTubeIframeAPIReady = () => {
    const ytPlayer = new YT.Player('intro-frame', {
      events: {
        onStateChange: e => {
          if (e.data === YT.PlayerState.ENDED) {
            const btn = document.getElementById('start-interview');
            btn.disabled = false;
            btn.classList.remove('btn-disabled');
          }
        }
      }
    });
  };

  // Optionally start with the button disabled + muted style
  const btn = document.getElementById('start-interview');
  btn.disabled = true;
  btn.classList.add('btn-disabled');
}
// ──────────────────────────────────────────────────────────

// Auto-advance timer removed — candidate decides when to start

        
        // Auto-advance timer
        // let countdown = 30;
        // const countdownEl = document.getElementById('intro-countdown');
        // const timerEl = document.getElementById('intro-timer');
        
        // const timer = setInterval(()=>{
        //   countdown--;
        //   countdownEl.textContent = countdown;
        //   if(countdown <= 0){
        //     clearInterval(timer);
        //     timerEl.innerHTML = '✅ Ready to begin';
        //     timerEl.className = 'status-indicator status-completed';
        //   }
        // }, 1000);
        
        // When Start Interview is clicked → begin questions
        document.getElementById('start-interview').addEventListener('click', ()=>{
          // clearInterval(timer);
          introBlock.remove();
          progressText.textContent = 'Starting questions...';
          runQuestionFlow(arr.slice(1)); // pass all question URLs
        });
        
        // Auto-start after 30 seconds
        // setTimeout(()=>{
        //   if(document.getElementById('start-interview')){
        //     document.getElementById('start-interview').click();
        //   }
        // }, 30000);
      }
    }

    /**
     * Enhanced question flow with better UI and progress tracking
     */
    async function runQuestionFlow(questions){
      let current = 0;
      const totalQuestions = questions.length;
      
      async function nextQuestion(){
        if(current >= totalQuestions){
          // Finished all questions
          content.innerHTML = `
            <div class="completion-card">
              <div style="font-size:64px;margin-bottom:16px">🎉</div>
              <h2 style="margin:0 0 12px 0;font-size:28px">Interview Completed!</h2>
              <p style="font-size:18px;opacity:0.9;margin:0">Thank you for your time. Your responses have been recorded successfully.</p>
            </div>
          `;
          
          // Update overall progress
          overallProgressBar.style.width = '100%';
          progressText.textContent = 'Interview completed!';
          return;
        }
        
        const qUrl = questions[current];
        const questionNumber = current + 1;
        
        // Update overall progress
        const overallProgress = ((current) / totalQuestions) * 100;
        overallProgressBar.style.width = overallProgress + '%';
        progressText.textContent = `Question ${questionNumber} of ${totalQuestions}`;
        
        const block = document.createElement('div');
        block.className = 'interview-card';
        block.innerHTML = `
          <div class="question-title">
            <span style="background:#3b82f6;color:white;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px">${questionNumber}</span>
            Question ${questionNumber} of ${totalQuestions}
          </div>
          
          <div class="video-container">
            <iframe src="${convertToEmbedUrl(qUrl, true)}" width="100%" height="320"></iframe>
          </div>
          
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
            <div>
              <h4 style="margin:0 0 12px 0;color:#374151">Preparation Time</h4>
              <div class="progress-container">
                <div id="grace-progress" class="progress-bar" style="width:0%"></div>
              </div>
              <div id="grace-status" class="status-indicator status-waiting">
                ⏳ Preparing... <span id="grace-countdown">30</span>s
              </div>
            </div>
            <div>
              <h4 style="margin:0 0 12px 0;color:#374151">Recording Time</h4>
              <div class="progress-container">
                <div id="record-progress" class="progress-bar" style="width:0%"></div>
              </div>
              <div id="record-status" class="status-indicator status-waiting">
                📹 Waiting for preparation...
              </div>
            </div>
          </div>
          
          <video id="playback-${current}" controls class="recording-preview" style="width:100%;max-width:400px;height:300px;display:none;margin:20px auto"></video>
          
          <div style="text-align:center;margin-top:20px">
            <div id="countdown-display" style="display:none">
              <div class="countdown-circle">
                <span id="countdown-number">3</span>
              </div>
              <p style="color:#6b7280;margin:0">Get ready to record...</p>
            </div>
          </div>
        `;
        
        content.innerHTML = ''; // replace previous block
        content.appendChild(block);
        
        const graceProgress = document.getElementById('grace-progress');
        const recordProgress = document.getElementById('record-progress');
        const graceStatus = document.getElementById('grace-status');
        const recordStatus = document.getElementById('record-status');
        const graceCountdownEl = document.getElementById('grace-countdown');
        const playback = document.getElementById(`playback-${current}`);
        const countdownDisplay = document.getElementById('countdown-display');
        const countdownNumber = document.getElementById('countdown-number');
        
        let stream = null;
        let recorder = null;
        let chunks = [];
        
        // 30s grace period with progress bar
        let graceTime = 30;
        const graceTimer = setInterval(()=>{
          graceTime--;
          const progress = ((30 - graceTime) / 30) * 100;
          graceProgress.style.width = progress + '%';
          graceCountdownEl.textContent = graceTime;
          
          if(graceTime <= 0){
            clearInterval(graceTimer);
            graceStatus.innerHTML = '✅ Preparation complete';
            graceStatus.className = 'status-indicator status-completed';
            startCountdown();
          }
        }, 1000);
        
        function startCountdown(){
          countdownDisplay.style.display = 'block';
          let count = 3;
          countdownNumber.textContent = count;
          
          const countTimer = setInterval(()=>{
            count--;
            if(count > 0){
              countdownNumber.textContent = count;
            } else {
              clearInterval(countTimer);
              countdownDisplay.style.display = 'none';
              startRecording();
            }
          }, 1000);
        }
        
        async function startRecording(){
          recordStatus.innerHTML = '🔴 Recording in progress...';
          recordStatus.className = 'status-indicator status-recording';
          recordProgress.className = 'progress-bar recording';
          
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
            recorder = new MediaRecorder(stream);
            chunks = [];
            
            recorder.ondataavailable = e=>{ 
              if(e.data.size) chunks.push(e.data); 
            };
            
            recorder.onstop = ()=>{
              const blob = new Blob(chunks, { type:'video/webm' });
              playback.src = URL.createObjectURL(blob);
              playback.style.display = 'block';
              stream.getTracks().forEach(t=>t.stop());
              
              recordStatus.innerHTML = '✅ Recording completed';
              recordStatus.className = 'status-indicator status-completed';
              recordProgress.className = 'progress-bar';
              uploadRecording(blob, token, current /* questionIndex */, 'Question text', 90 /* duration in secs */);
            };
            
            recorder.start();
            
            // 90s recording with progress
            let recordTime = 90;
            const recordTimer = setInterval(()=>{
              recordTime--;
              const progress = ((90 - recordTime) / 90) * 100;
              recordProgress.style.width = progress + '%';
              
              if(recordTime <= 0){
                clearInterval(recordTimer);
                if(recorder && recorder.state === 'recording'){
                  recorder.stop();
                }
                
                // 10s break before next question
                setTimeout(()=>{
                  current++;
                  nextQuestion();
                }, 3000); // Reduced break time for better flow
              }
            }, 1000);
            
          } catch(err){
            console.error(err);
            recordStatus.innerHTML = '❌ Camera/microphone error';
            recordStatus.className = 'status-indicator status-waiting';
          }
        }
      }
      
      nextQuestion();
    }

    // Initialize candidate UI
    createCandidateUI(arr);
  }
  
  function loadAdminPortal() {
    // ... (keep existing admin portal code unchanged) ...
    /********************** CONFIG **********************/
    const LOGO_URL = "";
    const BASE_DOMAIN = window.location.origin;
    /*****************************************************/

    // DOM Elements
    const loginPage = document.getElementById('login-page');
    const mainApp = document.getElementById('main-app');
    const notification = document.getElementById('notification');
    const notifText = document.getElementById('notification-text');

    // Navigation
    const navDashboard = document.getElementById('nav-dashboard');
    const navCreate = document.getElementById('nav-create');
    const navEmail = document.getElementById('nav-email');
    const logoutBtn = document.getElementById('logout-btn');

    // Pages
    const dashboardPage = document.getElementById('dashboard-page');
    const createPage = document.getElementById('create-page');
    const emailPage = document.getElementById('email-page');

    // Dashboard elements
    const filterType = document.getElementById('filter-type');
    const filterRole = document.getElementById('filter-role');
    const searchBox = document.getElementById('search-box');
    const resetFilters = document.getElementById('reset-filters');
    const interviewsList = document.getElementById('interviews-list');
    const emptyState = document.getElementById('empty-state');
    const totalInterviewsEl = document.getElementById('total-interviews');
    const completedInterviewsEl = document.getElementById('completed-interviews');
    const pendingInterviewsEl = document.getElementById('pending-interviews');
    const totalCandidatesEl = document.getElementById('total-candidates');

    // Create interview elements
    const backToDash = document.getElementById('back-to-dash');
    const interviewTitle = document.getElementById('interview-title');
    const interviewType = document.getElementById('interview-type');
    const interviewRole = document.getElementById('interview-role');
    const candidateNameCreate = document.getElementById('candidate-name-create');
    const candidateEmailCreate = document.getElementById('candidate-email-create');
    const introLinkInput = document.getElementById('intro-link');
    const newQuestionUrlInput = document.getElementById('new-question-url');
    const addQuestionBtn = document.getElementById('add-question');
    const questionsList = document.getElementById('questions-list');
    const generateLinkBtn = document.getElementById('generate-link');
    const generatedLinkBox = document.getElementById('generated-link-box');
    const generatedLinkInput = document.getElementById('generated-link');
    const copyLinkBtn = document.getElementById('copy-link');
    const openLinkBtn = document.getElementById('open-link');

    // Email elements
    const candidateNameEmail = document.getElementById('candidate-name-email');
    const candidateEmailEmail = document.getElementById('candidate-email-email');
    const jobRoleEmail = document.getElementById('job-role-email');
    const positionTypeEmail = document.getElementById('position-type-email');
    const emailSubjectInput = document.getElementById('email-subject');
    const previewTitle = document.getElementById('preview-title');
    const previewSubtitle = document.getElementById('preview-subtitle');
    const previewLogo = document.getElementById('preview-logo');
    const previewDate = document.getElementById('preview-date');
    const emailCtaContainer = document.getElementById('email-cta-container');
    const emailCtaButton = document.getElementById('email-cta-button');
    const emailRawLink = document.getElementById('email-raw-link');
    const generateFromCreateBtn = document.getElementById('generate-from-create');
    const sendEmailBtn = document.getElementById('send-email');
    const clearEmailBtn = document.getElementById('clear-email');

    // Login elements
    const loginBtn = document.getElementById('login-btn');
    const adminEmailInput = document.getElementById('admin-email');
    const adminPasswordInput = document.getElementById('admin-password');

    // Quill editor
    let quill = null;

    // State
    let questions = [];
    let lastGeneratedToken = null;
    let originalEmailHtml = null;

    // Helper functions
    function showNotification(msg, type='success') {
      notifText.textContent = msg;
      notification.className = `notification show ${type}`;
      setTimeout(()=> notification.classList.remove('show'), 3600);
    }
    
    function slugify(name) {
      return name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
    }
    
    function generateToken(){ return Math.random().toString(36).slice(2,10); }

    function convertToEmbedUrl(url){
      if(!url) return null;
      url = url.trim();
      const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/))([A-Za-z0-9_-]{11})/);
      if(yt && yt[1]) return { type:'youtube', raw:url, embed:`https://www.youtube.com/embed/${yt[1]}` };
      const dm = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if(dm && dm[1]) return { type:'drive', raw:url, embed:`https://drive.google.com/file/d/${dm[1]}/preview` };
      const dp = url.match(/id=([a-zA-Z0-9_-]+)/);
      if(dp && dp[1]) return { type:'drive', raw:url, embed:`https://drive.google.com/file/d/${dp[1]}/preview` };
      if(url.includes('/preview')) return { type:'drive', raw:url, embed:url };
      if(url.startsWith('http')) return { type:'other', raw:url, embed:url };
      return null;
    }

    function renderQuestions() {
      questionsList.innerHTML = '';
      if(!questions.length){
        questionsList.innerHTML = `<div style="color:#6b7280">No questions added yet</div>`;
        return;
      }
      questions.forEach((q, idx) => {
        const div = document.createElement('div');
        div.className = 'question-item';
        div.dataset.id = q.id;
        div.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div><strong>Question ${idx+1}</strong></div>
            <div class="question-controls">
              <button data-action="delete" data-id="${q.id}" class="btn-small btn-ghost">Delete</button>
            </div>
          </div>
          <div style="margin-top:8px;padding:8px;background:#f8f9fa;border-radius:4px;font-family:monospace;font-size:12px;word-break:break-all">${q.rawUrl}</div>
        `;
        questionsList.appendChild(div);
      });
      
      questionsList.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', e => {
          const action = e.currentTarget.getAttribute('data-action');
          const id = e.currentTarget.getAttribute('data-id');
          if(action === 'delete') removeQuestion(id);
        });
      });
    }

    function addQuestion(rawUrl){
      const parsed = convertToEmbedUrl(rawUrl);
      if(!parsed) { showNotification('Invalid link', 'error'); return false; }
      const id = 'q_' + Math.random().toString(36).slice(2,9);
      questions.push({ id, rawUrl: parsed.raw, embedUrl: parsed.embed, type: parsed.type });
      renderQuestions();
      return true;
    }
    
    function removeQuestion(id){ 
      questions = questions.filter(q=>q.id!==id); 
      renderQuestions(); 
    }

    function saveInterview(token, arrRaw, details){
      localStorage.setItem('interview_' + token, JSON.stringify(arrRaw));
      localStorage.setItem('interview_details_' + token, JSON.stringify(details));
    }


// load dashboard from localStorage
    function loadDashboard(){
  const items = [];
  for(let i=0; i<localStorage.length; i++){
    const key = localStorage.key(i);
    if(!key) continue;
    if(key.startsWith('interview_details_')){
      try{ 
        items.push(JSON.parse(localStorage.getItem(key))); 
      }catch(e){}
    }
  }

  // Get filter values (empty string means "All")
  const fType = filterType.value;
  const fRole = filterRole.value;
  const q = (searchBox.value||'').toLowerCase();

  // Fixed filter logic: empty string means show all
  const filtered = items.filter(d=>{
    if(fType && d.type !== fType) return false;
    if(fRole && d.role !== fRole) return false;
    if(q && !((d.candidateName||'').toLowerCase().includes(q) || (d.candidateEmail||'').toLowerCase().includes(q))) return false;
    return true;
  });

  // Calculate stats from ALL items, not filtered
  const total = items.length;
  let completed = 0;
  items.forEach(it=>{
    try{
      // Use correct key format: 'recordings_' + token (not 'interview_recordings_')
      const r = JSON.parse(localStorage.getItem('recordings_' + it.token) || '{}');
      if(Object.keys(r||{}).length) completed++;
    } catch(e){}
  });
  const pending = total - completed;
  
  // Update stats display
  totalInterviewsEl.textContent = filtered.length; // Show filtered count
  completedInterviewsEl.textContent = completed;
  pendingInterviewsEl.textContent = pending;
  totalCandidatesEl.textContent = filtered.length; // Show filtered count

  // Clear interview list
  interviewsList.innerHTML = '';
  
  // Show/hide empty state
  if(!filtered.length){ 
    emptyState.classList.remove('hidden'); 
    return; 
  }
  emptyState.classList.add('hidden');
  
  // Sort and render filtered interviews
  filtered.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
  filtered.forEach(d=>{
    const token = d.token;
    const link = `${BASE_DOMAIN}/temp.html?token=${token}`;
    
    // Check recording status with correct key format
    let status = 'pending';
    try {
      const recordings = JSON.parse(localStorage.getItem('recordings_' + token) || '{}');
      if(Object.keys(recordings).length > 0) {
        status = 'completed';
      }
    } catch(e) {}
    
    const card = document.createElement('div');
    card.className = 'interview-card';
    card.innerHTML = `
      <div class="interview-header">
        <div>
          <div style="font-weight:700">${escapeHtml(d.title)}</div>
          <div style="color:#6b7280;font-size:13px">${escapeHtml(d.candidateName)} • ${escapeHtml(d.candidateEmail)}</div>
        </div>
        <div style="text-align:right">
          <div class="status ${status}">${status}</div>
          <div style="font-size:12px;color:#6b7280;margin-top:6px">${new Date(d.createdAt).toLocaleString()}</div>
        </div>
      </div>
      <div style="margin-top:10px">
        <div style="font-family:monospace;background:#f7f7fb;padding:8px;border-radius:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:8px">${escapeHtml(link)}</div>
        <div style="display:flex;gap:8px">
          <button class="btn-small" onclick="copyToClipboard('${link}')">Copy Link</button>
          <button class="btn-small btn-secondary" onclick="window.open('${link}', '_blank')">Open</button>
          <button class="btn-small btn-ghost" data-email-token="${token}">📧 Email</button>
        </div>
      </div>
    `;

    // Show recordings if they exist
    try {
      const recordings = JSON.parse(localStorage.getItem('recordings_' + token) || '{}');
      if(Object.keys(recordings).length > 0){
        const uploadsDiv = document.createElement('div');
        uploadsDiv.style.marginTop = '8px';
        uploadsDiv.innerHTML = '<strong>Uploaded Recordings:</strong>';
        Object.entries(recordings).forEach(([idx, rec])=>{
          uploadsDiv.innerHTML += `<div style="margin-top:4px">Q${idx}: <a href="${rec.link}" target="_blank">View on Drive</a></div>`;
        });
        card.appendChild(uploadsDiv);
      }
    } catch(e) {}

    interviewsList.appendChild(card);
  });
}


// --- Event Listeners for Email Page ---




async function prefillEmailForm(token) {
    if (!token) return;

    const details = JSON.parse(localStorage.getItem(`interview_details_${token}`));
    if (!details) {
        return showNotification('Interview details not found.', 'error');
    }

    // 1. Switch to the email tab
    showSection('email');

    // 2. Populate basic form fields immediately
    candidateNameEmail.value = details.candidateName;
    candidateEmailEmail.value = details.candidateEmail;
    jobRoleEmail.value = details.role;
    positionTypeEmail.value = details.type;

    // 3. Automatically fetch and load the rich HTML template from the backend
    const templateData = {
        candidateName: details.candidateName,
        role: details.role,
        type: details.type,
        interviewLink: `${BASE_DOMAIN}/temp.html?token=${details.token}`,
        questionsCount: details.questionsCount
    };

    

    try {
        const token = localStorage.getItem('auth_token');
    
        if (!token) {
            throw new Error('Authentication token not found. Please log in again.');
        }
        const response = await fetch('http://localhost:8080/api/email/generate-template', {
            method: 'POST',
            headers: {  
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
           },
            body: JSON.stringify(templateData),
        });

        if (!response.ok) {
        console.log('Response:', response); 
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
    }
        
        const data = await response.json();
        
        // DEBUG: Log the actual response structure
        console.log('Full response:', data);
        console.log('Template object:', data.template);
        console.log('Subject:', data.template?.subject);
        console.log('HTML length:', data.template?.emailHtml?.length);
        
        // Check if elements exist
        console.log('Email subject input exists:', !!emailSubjectInput);
        console.log('Quill editor exists:', !!quill);
        // ✅ STORE THE ORIGINAL HTML
        originalEmailHtml = data.template.emailHtml;
        
        // Try to populate
        if (data.template && data.template.subject) {
            emailSubjectInput.value = data.template.subject;
            console.log('Subject set to:', emailSubjectInput.value);
        }

    
        if (quill && data.template && data.template.emailHtml) {
          quill.setText(''); // Clear existing content first
          quill.clipboard.dangerouslyPasteHTML(0, data.template.emailHtml);
          console.log('Quill content set with clear and paste');}


        showNotification('Email form pre-filled successfully!');

        
    } catch (err) {
        showNotification(err.message, 'error');
    }
}

interviewsList.addEventListener('click', (e) => {
    // Check if an "Email" button was clicked
    if (e.target && e.target.matches('[data-email-token]')) {
        const token = e.target.getAttribute('data-email-token');
        prefillEmailForm(token);
    }
});


// 1. Load data from the last created interview
generateFromCreateBtn.addEventListener('click', async () => {
    if (!lastGeneratedToken) {
        return showNotification('Please generate an interview link first.', 'error');
    }
    const details = JSON.parse(localStorage.getItem('interview_details_' + lastGeneratedToken));
    if (!details) {
        return showNotification('Could not find last interview details.', 'error');
    }

    const templateData = {
        candidateName: details.candidateName,
        role: details.role,
        type: details.type,
        interviewLink: `${BASE_DOMAIN}/temp.html?token=${details.token}`,
        questionsCount: details.questionsCount
    };

    

    try {
        const token = localStorage.getItem('auth_token');
          if (!token) {
              return showNotification('Authentication token not found.', 'error');
          }
        const response = await fetch('http://localhost:8080/api/email/generate-template', {
            method: 'POST',
            headers: {  'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json' },
            body: JSON.stringify(templateData),
        });
        if (!response.ok) {
        console.log('Response:', response); 
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
    }
        const data = await response.json();
        
        // Populate the email form
        candidateEmailEmail.value = details.candidateEmail;
        emailSubjectInput.value = data.template.subject;
        quill.root.innerHTML = data.template.emailHtml;

        // ✅ STORE THE ORIGINAL HTML
        originalEmailHtml = data.template.emailHtml;

        showNotification('Email template loaded!');
    } catch (err) {
        showNotification(err.message, 'error');
    }
});

// 2. Send the final email
sendEmailBtn.addEventListener('click', async () => {
    const to = candidateEmailEmail.value.trim();
    const subject = emailSubjectInput.value.trim();
    // ✅ USE ORIGINAL HTML INSTEAD OF QUILL CONTENT
    const html = originalEmailHtml || quill.root.innerHTML; // Fallback to Quill if no original

    if (!to || !subject) {
        return showNotification('Recipient and subject are required.', 'error');
    }

    sendEmailBtn.disabled = true;
    sendEmailBtn.textContent = 'Sending...';

    try {
    // Get the token from localStorage
    const token = localStorage.getItem('auth_token');
    
    if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
    }

    const response = await fetch('http://localhost:8080/api/email/send-email', {
        method: 'POST',
        headers: {  
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ to, subject, html })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || 'Failed to send email.');
    }
    
    showNotification('Email sent successfully!');
    
} catch (error) {
    console.error('Send email error:', error);
    showNotification(error.message, 'error');
}finally {
        sendEmailBtn.disabled = false;
        sendEmailBtn.textContent = '📧 Send Email';
    }
});

// 3. Clear the email form
clearEmailBtn.addEventListener('click', () => {
    candidateEmailEmail.value = '';
    emailSubjectInput.value = '';
    originalEmailHtml = null;
    if (quill) {
        quill.root.innerHTML = '';
    }
});




    // Global function for copying links
    window.copyToClipboard = function(text) {
      navigator.clipboard.writeText(text).then(() => {
        showNotification('Link copied to clipboard');
      });
    };

    function showSection(name){
      dashboardPage.classList.add('hidden');
      createPage.classList.add('hidden');
      emailPage.classList.add('hidden');
      navDashboard.classList.remove('active'); 
      navCreate.classList.remove('active'); 
      navEmail.classList.remove('active');
      
      if(name==='dashboard'){ 
        dashboardPage.classList.remove('hidden'); 
        navDashboard.classList.add('active'); 
        loadDashboard(); 
      }
      if(name==='create'){ 
        createPage.classList.remove('hidden'); 
        navCreate.classList.add('active'); 
      }
      if(name==='email'){ 
        emailPage.classList.remove('hidden'); 
        navEmail.classList.add('active'); 
        initializeQuill(); 
      }
    }

    function initializeQuill(){
      if(quill) return;
      quill = new Quill('#email-editor', {
        theme: 'snow',
        modules: { toolbar: [
          [{ header: [1,2,false] }], ['bold','italic','underline'], [{ 'list':'ordered' },{ 'list':'bullet' }], ['link'], ['clean']
        ] },
        placeholder: 'Write your email content here...'
      });
    }

    function escapeHtml(s){ 
      if(s===null||s===undefined) return ''; 
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"&#039;"); 
    }

    // Event Listeners
    window.addEventListener('beforeunload', (e)=>{
      if(progressText.textContent !== 'Interview completed!'){
        e.preventDefault();
        e.returnValue = '';
      }
    });

    loginBtn.addEventListener('click', async () => {
    const email = adminEmailInput.value.trim();
    const password = adminPasswordInput.value.trim();
    
    if (!email || !password) {
        showNotification('Please enter both email and password', 'error');
        return;
    }
    
    try {
        // Disable login button during request
        loginBtn.disabled = true;
        loginBtn.textContent = 'Logging in...';
        
        const response = await fetch('http://localhost:8080/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store the token and user info
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_info', JSON.stringify(data.user));
            
            // Optional: Store individual user details for easy access
            localStorage.setItem('user_id', data.user.id);
            localStorage.setItem('user_name', data.user.name);
            localStorage.setItem('user_role', data.user.role);
            
            // Update UI
            loginPage.classList.add('hidden');
            mainApp.classList.remove('hidden');
            showSection('dashboard');
            showNotification(data.message || 'Logged in successfully');
            
            // Optional: Update UI with user info
            // updateUserInterface(data.user);
            
        } else {
            showNotification(data.message || 'Invalid credentials', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Connection error. Please try again.', 'error');
    } finally {
        // Re-enable login button
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
    }
});


    logoutBtn.addEventListener('click', () => {
    // Clear all authentication data
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_name');
    localStorage.removeItem('user_role');
    
    // Clear form inputs
    adminEmailInput.value = '';
    adminPasswordInput.value = '';
    
    // Reset UI
    mainApp.classList.add('hidden');
    loginPage.classList.remove('hidden');
    
    // Clear user-specific UI
    document.querySelectorAll('.user-name').forEach(el => el.textContent = '');
    document.querySelectorAll('.user-email').forEach(el => el.textContent = '');
    
    showNotification('Logged out successfully');
});


    navDashboard.addEventListener('click', ()=> showSection('dashboard'));
    navCreate.addEventListener('click', ()=> showSection('create'));
    navEmail.addEventListener('click', ()=> showSection('email'));
    backToDash.addEventListener('click', ()=> showSection('dashboard'));

    addQuestionBtn.addEventListener('click', ()=> { 
      const url = newQuestionUrlInput.value.trim(); 
      if(!url) return showNotification('Please enter a question URL', 'error'); 
      if(addQuestion(url)){ 
        newQuestionUrlInput.value=''; 
        showNotification('Question added'); 
      } 
    });

    generateLinkBtn.addEventListener('click', ()=>{
      const title = interviewTitle.value.trim();
      const type = interviewType.value;
      const role = interviewRole.value;
      const candidateName = candidateNameCreate.value.trim();
      const candidateEmail = candidateEmailCreate.value.trim();
      const intro = introLinkInput.value.trim();
      
      if(!title||!type||!role||!candidateName||!candidateEmail) {
        return showNotification('Please fill all required fields', 'error');
      }
      if(!intro) return showNotification('Please add intro video', 'error');
      if(!questions.length) return showNotification('Please add at least one question', 'error');
      
      const arrRaw = [intro].concat(questions.map(q=>q.rawUrl));
      const token = generateToken();
      const details = { 
        token, title, type, role, candidateName, candidateEmail, 
        questionsCount: questions.length, createdAt: new Date().toISOString() 
      };
      
      saveInterview(token, arrRaw, details);
      lastGeneratedToken = token;
      const link = `${BASE_DOMAIN}/temp.html?token=${token}`;
      generatedLinkInput.value = link;
      generatedLinkBox.classList.remove('hidden');
      showNotification('Candidate link generated successfully');
      loadDashboard();
    });

    copyLinkBtn.addEventListener('click', ()=> { 
      generatedLinkInput.select(); 
      document.execCommand('copy'); 
      showNotification('Link copied to clipboard'); 
    });

    openLinkBtn.addEventListener('click', ()=> { 
      const url = generatedLinkInput.value; 
      if(url) window.open(url,'_blank'); 
    });

    // Initialize
    renderQuestions();
    loadDashboard();
  }
})();
