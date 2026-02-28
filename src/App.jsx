import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom'
import './App.css'

// API Constants
const SYSTEM_API = "https://funds-mauve.vercel.app/api";
const EXTERNAL_API = "https://mpesab.vercel.app";
const BACKEND_PAYMENT = "https://newpayment-srpu.onrender.com";

// Token format helpers
function getYearLetter() {
  const year = new Date().getFullYear();
  const offset = year - 2026;
  return String.fromCharCode(85 + offset);
}

function getMonthThirdLetter() {
  const thirdLetters = "ABCDEFGHIJKL";
  return thirdLetters[new Date().getMonth()];
}

function getDayCode() {
  const day = new Date().getDate();
  if (day <= 9) {
    return day.toString();
  } else {
    return String.fromCharCode(65 + (day - 10));
  }
}

function generateToken() {
  const yearLetter = getYearLetter();
  const monthLetter = getMonthThirdLetter();
  const dayCode = getDayCode();
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${yearLetter}${monthLetter}${dayCode}K${randomPart}`;
}

function formatBalance(amount) {
  return "Ksh " + Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatNumericDate() {
  const now = new Date();
  const day = now.getDate().toString().padStart(2, '0');
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const year = now.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatTime12Hour() {
  const now = new Date();
  return now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function calculateCost(amt) {
  if (amt <= 100) return 0;
  if (amt <= 500) return 7;
  if (amt <= 1000) return 13;
  if (amt <= 5000) return 25;
  if (amt <= 10000) return 55;
  if (amt <= 20000) return 75;
  return 108;
}

function calculateWithdrawFee(amount) {
  if (amount < 50) return 0;
  if (amount <= 100) return 11;
  if (amount <= 500) return 28;
  if (amount <= 1000) return 28;
  if (amount <= 1500) return 30;
  if (amount <= 3500) return 30;
  if (amount <= 5000) return 69;
  if (amount <= 7500) return 87;
  if (amount <= 10000) return 115;
  if (amount <= 15000) return 167;
  if (amount <= 20000) return 185;
  if (amount <= 250000) return 309;
  return 309;
}

// Protected Route Component
function ProtectedRoute({ children }) {
  const user = JSON.parse(localStorage.getItem('mledger_user'));
  if (!user) {
    return <Navigate to="/" replace />;
  }
  return children;
}

// Messages Component (index.html)
function Messages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadMessages();
    
    const handleOnline = () => loadMessages();
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOnline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOnline);
    };
  }, []);

  const loadMessages = async () => {
    const container = document.getElementById("messages");
    try {
      const res = await fetch(`${EXTERNAL_API}/transactions`);
      if (!res.ok) throw new Error("Network response was not ok");
      const data = await res.json();
      localStorage.setItem("cached_transactions", JSON.stringify(data));
      setMessages(data.reverse());
      setLoading(false);
    } catch (err) {
      const cached = localStorage.getItem("cached_transactions");
      if (cached) {
        setMessages(JSON.parse(cached).reverse());
      }
      setLoading(false);
    }
  };

  const extractFirstUrl = (text) => {
    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi;
    const match = text.match(urlRegex);
    if (!match) return null;
    let url = match[0].trim();
    if (url.startsWith('www.')) url = 'https://' + url;
    url = url.replace(/[.,!?;)\]}>]+$/g, '');
    return url;
  };

  const isMpesaRelatedLink = (url) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    return lower.includes('mpesa') || lower.includes('safaricom');
  };

  const getFaviconUrl = (url) => {
    if (!url) return null;
    try {
      const domain = new URL(url).origin;
      return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
    } catch { return null; }
  };

  const renderMessageContent = (text) => {
    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi;
    let safe = text.replace(/&/g, '&amp;').replace(/</g, '<').replace(/>/g, '>');
    return safe.replace(urlRegex, (match) => {
      let full = match.startsWith('www.') ? 'https://' + match : match;
      return `<a href="${full}" target="_blank" rel="noopener noreferrer" style="color:#60a5fa; text-decoration:underline;">${match}</a>`;
    });
  };

  const extractTimeFromMessage = (message) => {
    const match = message.match(/at (\d{1,2}:\d{2} (?:AM|PM))/i);
    return match ? match[1] : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const moreClickCount = { count: 0, timeout: null };
  const handleMoreClick = () => {
    moreClickCount.count++;
    clearTimeout(moreClickCount.timeout);
    if (moreClickCount.count === 3) {
      loadMessages();
      moreClickCount.count = 0;
    } else {
      moreClickCount.timeout = setTimeout(() => { moreClickCount.count = 0; }, 400);
    }
  };

  const tapCount = { count: 0, timeout: null };
  const handleNoReplyClick = () => {
    tapCount.count++;
    clearTimeout(tapCount.timeout);
    if (tapCount.count === 3) {
      navigate('/ksen');
      tapCount.count = 0;
    } else {
      tapCount.timeout = setTimeout(() => { tapCount.count = 0; }, 400);
    }
  };

  return (
    <>
      <div className="messages-header">
        <img src="/logo.png" className="logo" alt="logo" />
        <h1 className="header-title"></h1>
        <div className="more-menu" id="moreBtn" onClick={handleMoreClick}>⋮</div>
      </div>
      <div className="page-content">
        <div className="messages-container" id="messages">
          {loading ? (
            <div className="offline-message">Loading...</div>
          ) : messages.length === 0 ? (
            <div className="offline-message">No messages available</div>
          ) : (
            messages.map((tx, index) => {
              const url = extractFirstUrl(tx.message);
              let previewHtml = '';
              if (url) {
                if (isMpesaRelatedLink(url)) {
                  previewHtml = (
                    <div style={{ margin: '8px -14px -10px -14px', borderRadius: '0 0 18px 18px', overflow: 'hidden', background: '#00A859', width: 'calc(100% + 28px)' }}>
                      <img src="https://upload.wikimedia.org/wikipedia/commons/3/3b/M-PESA_LOGO-01.svg" style={{ width: '100%', padding: '25px 0' }} alt="M-PESA" />
                    </div>
                  );
                } else {
                  const favicon = getFaviconUrl(url);
                  if (favicon) {
                    previewHtml = (
                      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', opacity: 0.85 }}>
                        <img src={favicon} style={{ width: '20px', height: '20px' }} alt="" />
                        <span>{new URL(url).hostname}</span>
                      </div>
                    );
                  }
                }
              }
              return (
                <div key={index} className="message-bubble">
                  <div style={{ wordBreak: 'break-word' }} dangerouslySetInnerHTML={{ __html: renderMessageContent(tx.message) }} />
                  {previewHtml}
                  <div className="message-time">{extractTimeFromMessage(tx.message)}</div>
                </div>
              );
            })
          )}
        </div>
        <div className="no-reply-info" id="noReplyBar" onClick={handleNoReplyClick}>
          You can't reply to this short code. Learn more
        </div>
      </div>
      <div className="install-btn" id="installBtn">
        <span>⬇️</span> Install App
      </div>
    </>
  );
}

// Dashboard Component (menu.html)
function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState('...');
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('mledger_user'));
    if (!userData) {
      navigate('/');
      return;
    }
    setUser(userData);
    setGreeting();
  }, [navigate]);

  const setGreeting = () => {
    const hour = new Date().getHours();
    let greeting = "Good evening,";
    if (hour >= 0 && hour < 12) greeting = "Good morning,";
    else if (hour >= 12 && hour < 17) greeting = "Good afternoon,";
    document.getElementById('time-greeting').innerText = greeting;
  };

  const toggleBalance = async () => {
    if (!isHidden) {
      try {
        const response = await fetch(`${SYSTEM_API}/balance/${user.phone}`);
        const data = await response.json();
        if (data.success) {
          setBalance(Number(data.balance).toLocaleString(undefined, { minimumFractionDigits: 2 }));
        }
      } catch (err) {
        setBalance('0.00');
      }
      setIsHidden(true);
    } else {
      setBalance('...');
      setIsHidden(false);
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  const showPayOptions = () => {
    document.getElementById('payModal').style.display = 'flex';
  };

  const closePayModal = () => {
    document.getElementById('payModal').style.display = 'none';
  };

  const goTo = (page) => {
    closePayModal();
    navigate(page);
  };

  const handleModalClick = (e) => {
    if (e.target.id === 'payModal') {
      closePayModal();
    }
  };

  if (!user) return null;

  return (
    <>
      <header>
        <div className="user-greeting">
          <p id="time-greeting">Good ,</p>
          <h2 id="name">{user.full_name.toUpperCase()} 👋</h2>
        </div>
        <div style={{ fontSize: '1.2rem' }}>🔔 🕘</div>
      </header>

      <div className="balance-card">
        <div className="balance-label">Balance</div>
        <div className="balance-container">
          <h1 id="bal">Ksh {balance}</h1>
          <span id="eye-icon" className="toggle-eye" onClick={toggleBalance}>👁️‍🗨️</span>
        </div>
        <div className="fuliza-text">Available FULIZA KSH00.00</div>
      </div>

      <div className="quick-actions">
        <div className="action-item" onClick={() => navigate('/send')}>
          <div className="action-icon bg-green">⇄</div>
          <p>Send and Request</p>
        </div>
        <div className="action-item" onClick={showPayOptions}>
          <div className="action-icon bg-blue">💸</div>
          <p>Pay</p>
        </div>
        <div className="action-item" onClick={() => navigate('/withdraw')}>
          <div className="action-icon bg-red">↓</div>
          <p>Withdraw</p>
        </div>
        <div className="action-item" onClick={() => navigate('/fund')}>
          <div className="action-icon bg-cyan">📱</div>
          <p>Airtime</p>
        </div>
      </div>

      <div className="section-header">
        <h3>Financial Services</h3>
        <a href="#" className="view-all">View all</a>
      </div>

      <div className="services-grid">
        {['M-Shwari', 'Fuliza', 'Pochi la Biashara', 'ZiiDi Trader', 'ZiiDi Invest', 'Tuunza',
          'KCB M-PESA', 'Equity Bank', 'Absa Bank', 'Co-operative Bank', 'NCBA Bank', 'DTB Bank',
          'Standard Chartered', 'I&M Bank', 'Stanbic Bank', 'Mwalimu National', 'Stima Sacco',
          'Harambee Sacco', 'Kenya Police Sacco', 'Unaitas Sacco', 'Sheria Sacco', 'Afya Sacco',
          'Metropol CRB', 'Tala', 'Branch', 'Zenka', 'Okash', 'Timiza', 'CreditSage',
          'Old Mutual', 'Britam', 'Jubilee Insurance'].map((service, idx) => (
          <div key={idx} className="service-card">
            <div className={`service-img ${idx < 6 ? 'bg-green' : idx < 15 ? 'bg-blue' : idx < 23 ? 'bg-cyan' : 'bg-purple'}`}></div>
            {service}
          </div>
        ))}
      </div>

      <nav className="bottom-nav">
        <div className="nav-item active"><span className="nav-icon">🏠</span>Home</div>
        <div className="nav-item"><span className="nav-icon">💸</span>Transact</div>
        <div className="nav-item"><span className="nav-icon">▦</span>Services</div>
        <div className="nav-item" onClick={logout}><span className="nav-icon">👤</span>Return Home</div>
      </nav>

      <div id="payModal" className="modal" onClick={handleModalClick}>
        <div className="modal-content">
          <div className="modal-header">
            Choose Payment Type
            <span className="modal-close" onClick={closePayModal}>×</span>
          </div>
          <div className="modal-options">
            <button className="modal-btn" onClick={() => goTo('/pochi')}>Pochi</button>
            <button className="modal-btn" onClick={() => goTo('/till')}>Till Number</button>
            <button className="modal-btn" onClick={() => goTo('/paybill')}>Paybill Number</button>
          </div>
        </div>
      </div>
    </>
  );
}

// SIMToolkit Component (act.html)
function SIMToolkit() {
  const navigate = useNavigate();

  const showLipaOptions = () => {
    document.getElementById('lipaModal').style.display = 'flex';
  };

  const closeLipaModal = () => {
    document.getElementById('lipaModal').style.display = 'none';
  };

  const goTo = (page) => {
    closeLipaModal();
    navigate(page);
  };

  const handleModalClick = (e) => {
    if (e.target.id === 'lipaModal') {
      closeLipaModal();
    }
  };

  return (
    <>
      <div className="container">
        <ul className="menu-list">
          <li className="menu-item">SIM ToolKit</li>
          <li className="menu-item" onClick={() => navigate('/send')}>Send Money</li>
          <li className="menu-item" onClick={() => navigate('/withdraw')}>Withdraw Cash</li>
          <li className="menu-item" onClick={() => navigate('/fund')}>Buy Airtime</li>
          <li className="menu-item">Loans and Savings</li>
          <li className="menu-item" onClick={showLipaOptions}>Lipa na M-PESA</li>
          <li className="menu-item special" onClick={() => navigate('/se')}>My Account</li>
        </ul>
      </div>

      <div id="lipaModal" className="modal" onClick={handleModalClick}>
        <div className="sub-content">
          <div className="sub-title">Lipa na M-PESA</div>
          <div className="sub-item" onClick={() => goTo('/paybill')}>Paybill Number</div>
          <div className="sub-item" onClick={() => goTo('/till')}>Till Number</div>
          <div className="sub-item" onClick={() => goTo('/pochi')}>Pochi la Biashara</div>
        </div>
      </div>
    </>
  );
}

// Send Money Component
function SendMoney() {
  const navigate = useNavigate();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [sending, setSending] = useState(false);

  const user = JSON.parse(localStorage.getItem('mledger_user'));

  const showStatus = (msg, isError = false) => {
    setStatus(msg);
    setStatusError(isError);
  };

  const nextStep = (next) => {
    setStep(next);
    setStatus('');
  };

  const handlePhoneOk = async () => {
    if (!phone.trim()) return showStatus('Enter phone number', true);
    showStatus('Looking up name...');
    try {
      const res = await fetch(`${EXTERNAL_API}/lookup/${phone}`);
      const data = await res.json();
      if (data.found && data.name) setName(data.name);
    } catch {}
    nextStep('amount');
  };

  const handleAmountOk = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return showStatus('Enter a valid amount', true);
    const cost = calculateCost(amt);
    const required = amt + cost;
    if (required > user.balance) {
      return showStatus(`Available airtime: ${formatBalance(user.balance)}\nNeed more airtime: ${formatBalance(required)}`, true);
    }
    nextStep('name');
  };

  const handleNameOk = () => {
    if (!name.trim()) return showStatus('Please enter full name', true);
    nextStep('options');
  };

  const handleSend = async () => {
    const amt = parseFloat(amount);
    const cost = calculateCost(amt);
    setSending(true);
    showStatus('Processing...');

    try {
      const sysRes = await fetch(`${SYSTEM_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromPhone: user.phone,
          toPhone: phone,
          amount: amt
        })
      });

      const sysData = await sysRes.json();
      if (!sysRes.ok) throw new Error(sysData.error || 'Transaction failed');

      user.balance = sysData.balance;
      localStorage.setItem('mledger_user', JSON.stringify(user));

      const token = generateToken();
      const dateStr = formatNumericDate();
      const timeStr = formatTime12Hour();
      const message = `${token} Confirmed. Ksh${amt.toFixed(2)} sent to ${name} ${phone} on ${dateStr} at ${timeStr}. New M-PESA balance is Ksh${user.balance.toFixed(2)}.Transaction Cost,Ksh${cost.toFixed(2)}. Amount you can transact within the day is 499,777.00.Earn interest daily on Ziidi MMF,Dial*334#`;

      showStatus(message);

      fetch(`${EXTERNAL_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, name, amount: amt, message, token, cost })
      }).catch(() => {});

      setTimeout(() => navigate('/act'), 1800);
    } catch (e) {
      showStatus(e.message || 'Transaction failed', true);
      setSending(false);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="left-content">
      <div className="container">
        {step === 'phone' && (
          <>
            <div className="current-step active">Enter phone no.</div>
            <input type="text" className="active" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="" />
            <button className="active" onClick={handlePhoneOk}>OK</button>
          </>
        )}
        {step === 'amount' && (
          <>
            <div className="current-step active">Enter Amount</div>
            <input type="number" className="active" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ksh" />
            <button className="active" onClick={handleAmountOk}>OK</button>
          </>
        )}
        {step === 'name' && (
          <>
            <div className="current-step active">Enter Full Name</div>
            <div className="search-note">Confirm Name (Edit if incorrect)</div>
            <input type="text" className="active" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
            <button className="active" onClick={handleNameOk}>OK</button>
          </>
        )}
        {step === 'options' && (
          <>
            <div className="current-step active">Finalize Transaction</div>
            <button className="active" onClick={handleSend} disabled={sending}>Confirm & Send</button>
          </>
        )}
        <div className={`status-text ${status ? 'active' : ''} ${statusError ? 'error' : ''}`}>{status}</div>
      </div>
    </div>
  );
}

// Withdraw Component
function Withdraw() {
  const navigate = useNavigate();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [sending, setSending] = useState(false);

  const user = JSON.parse(localStorage.getItem('mledger_user'));

  const showStatus = (msg, isError = false) => {
    setStatus(msg);
    setStatusError(isError);
  };

  const nextStep = (next) => {
    setStep(next);
    setStatus('');
  };

  const handlePhoneOk = async () => {
    if (!phone.trim()) return showStatus('Please enter business number', true);
    try {
      const res = await fetch(`${EXTERNAL_API}/lookup/${phone}`);
      const data = await res.json();
      if (data.found && data.name) setName(data.name);
    } catch {}
    nextStep('account');
  };

  const handleAccountOk = () => {
    if (!account.trim()) return showStatus('Enter account number', true);
    nextStep('amount');
  };

  const handleAmountOk = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return showStatus('Invalid amount', true);
    const fee = calculateWithdrawFee(amt);
    const totalRequired = amt + fee;
    if (totalRequired > user.balance) {
      return showStatus(`Balance airtime: ${formatBalance(user.balance)}. Needed: ${formatBalance(totalRequired)}`, true);
    }
    nextStep('name');
  };

  const handleNameOk = () => {
    if (!name.trim()) return showStatus('Enter full name', true);
    nextStep('options');
  };

  const handleSend = async () => {
    const amt = parseFloat(amount);
    const fee = calculateWithdrawFee(amt);
    setSending(true);

    try {
      const sysRes = await fetch(`${SYSTEM_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromPhone: user.phone, toPhone: phone, amount: amt })
      });

      const sysData = await sysRes.json();
      if (!sysRes.ok) throw new Error(sysData.error || 'Transaction failed');

      user.balance = sysData.balance;
      localStorage.setItem('mledger_user', JSON.stringify(user));

      const token = generateToken();
      const dateStr = formatNumericDate();
      const timeStr = formatTime12Hour();
      const message = `${token} Confirmed on ${dateStr} at ${timeStr} Withdraw KSh ${amt.toFixed(2)} from ${account} - ${name} New M-PESA balance is Ksh${user.balance.toFixed(2)}. Transaction cost, KSh${fee}. Amount you can transact within the day is 495,777.00.`;

      showStatus(message);

      setTimeout(() => navigate('/act'), 1800);
    } catch (e) {
      showStatus(e.message || 'Transaction failed', true);
      setSending(false);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="left-content">
      <div className="container">
        {step === 'phone' && (
          <>
            <div className="current-step active">Enter agent no.</div>
            <input type="text" className="active" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button className="active" onClick={handlePhoneOk}>OK</button>
          </>
        )}
        {step === 'account' && (
          <>
            <div className="current-step active">Enter Store Number</div>
            <input type="text" className="active" value={account} onChange={(e) => setAccount(e.target.value)} />
            <button className="active" onClick={handleAccountOk}>OK</button>
          </>
        )}
        {step === 'amount' && (
          <>
            <div className="current-step active">Enter Amount</div>
            <input type="number" className="active" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="active" onClick={handleAmountOk}>OK</button>
          </>
        )}
        {step === 'name' && (
          <>
            <div className="current-step active">Recipient Name</div>
            <div className="search-note">Edit if incorrect</div>
            <input type="text" className="active" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="active" onClick={handleNameOk}>OK</button>
          </>
        )}
        {step === 'options' && (
          <>
            <div className="current-step active">Finalize Transaction</div>
            <button className="active" onClick={handleSend} disabled={sending}>Send</button>
          </>
        )}
        <div className={`status-text ${status ? 'active' : ''} ${statusError ? 'error' : ''}`}>{status}</div>
      </div>
    </div>
  );
}

// Paybill Component
function Paybill() {
  const navigate = useNavigate();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [sending, setSending] = useState(false);

  const user = JSON.parse(localStorage.getItem('mledger_user'));

  const showStatus = (msg, isError = false) => {
    setStatus(msg);
    setStatusError(isError);
  };

  const nextStep = (next) => {
    setStep(next);
    setStatus('');
  };

  const handlePhoneOk = async () => {
    if (!phone.trim()) return showStatus('Please enter business number', true);
    try {
      const res = await fetch(`${EXTERNAL_API}/lookup/${phone}`);
      const data = await res.json();
      if (data.found && data.name) setName(data.name);
    } catch {}
    nextStep('account');
  };

  const handleAccountOk = () => {
    if (!account.trim()) return showStatus('Enter account number', true);
    nextStep('amount');
  };

  const handleAmountOk = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return showStatus('Invalid amount', true);
    const cost = calculateCost(amt);
    const required = amt + cost;
    if (required > user.balance) {
      return showStatus(`Balance: ${formatBalance(user.balance)}. Needed: ${formatBalance(required)}`, true);
    }
    nextStep('name');
  };

  const handleNameOk = () => {
    if (!name.trim()) return showStatus('Enter full name', true);
    nextStep('options');
  };

  const handleSend = async () => {
    const amt = parseFloat(amount);
    const cost = calculateCost(amt);
    setSending(true);

    try {
      const sysRes = await fetch(`${SYSTEM_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromPhone: user.phone, toPhone: phone, amount: amt })
      });

      const sysData = await sysRes.json();
      if (!sysRes.ok) throw new Error(sysData.error || 'Transaction failed');

      user.balance = sysData.balance;
      localStorage.setItem('mledger_user', JSON.stringify(user));

      const token = generateToken();
      const dateStr = formatNumericDate();
      const timeStr = formatTime12Hour();
      const message = `${token} Confirmed. Ksh${amt.toFixed(2)} transferred to ${name} for account ${account} on ${dateStr} at ${timeStr}. Merchant Account Balance is Ksh${user.balance.toFixed(2)}.`;

      showStatus(message);

      setTimeout(() => navigate('/act'), 1800);
    } catch (e) {
      showStatus(e.message || 'Transaction failed', true);
      setSending(false);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="left-content">
      <div className="container">
        {step === 'phone' && (
          <>
            <div className="current-step active">Enter business no.</div>
            <input type="text" className="active" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button className="active" onClick={handlePhoneOk}>OK</button>
          </>
        )}
        {step === 'account' && (
          <>
            <div className="current-step active">Enter Account Number</div>
            <input type="text" className="active" value={account} onChange={(e) => setAccount(e.target.value)} />
            <button className="active" onClick={handleAccountOk}>OK</button>
          </>
        )}
        {step === 'amount' && (
          <>
            <div className="current-step active">Enter Amount</div>
            <input type="number" className="active" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="active" onClick={handleAmountOk}>OK</button>
          </>
        )}
        {step === 'name' && (
          <>
            <div className="current-step active">Recipient Name</div>
            <div className="search-note">Edit if incorrect</div>
            <input type="text" className="active" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="active" onClick={handleNameOk}>OK</button>
          </>
        )}
        {step === 'options' && (
          <>
            <div className="current-step active">Finalize Transaction</div>
            <button className="active" onClick={handleSend} disabled={sending}>Send</button>
          </>
        )}
        <div className={`status-text ${status ? 'active' : ''} ${statusError ? 'error' : ''}`}>{status}</div>
      </div>
    </div>
  );
}

// Till Component
function TillPayment() {
  const navigate = useNavigate();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [sending, setSending] = useState(false);

  const user = JSON.parse(localStorage.getItem('mledger_user'));

  const showStatus = (msg, isError = false) => {
    setStatus(msg);
    setStatusError(isError);
  };

  const nextStep = (next) => {
    setStep(next);
    setStatus('');
  };

  const handlePhoneOk = async () => {
    if (!phone.trim()) return showStatus('Enter till number', true);
    try {
      const res = await fetch(`${EXTERNAL_API}/lookup/${phone}`);
      const data = await res.json();
      if (data.found && data.name) setName(data.name);
    } catch {}
    nextStep('amount');
  };

  const handleAmountOk = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return showStatus('Enter a valid amount', true);
    nextStep('name');
  };

  const handleNameOk = () => {
    if (!name.trim()) return showStatus('Please enter full name', true);
    nextStep('options');
  };

  const handleSend = async () => {
    const amt = parseFloat(amount);
    setSending(true);

    try {
      const sysRes = await fetch(`${SYSTEM_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromPhone: user.phone, toPhone: phone, amount: amt })
      });

      const sysData = await sysRes.json();
      if (!sysRes.ok) throw new Error(sysData.error || 'Transaction failed');

      user.balance = sysData.balance;
      localStorage.setItem('mledger_user', JSON.stringify(user));

      const token = generateToken();
      const dateStr = formatNumericDate();
      const timeStr = formatTime12Hour();
      const message = `${token} Confirmed. Ksh${amt.toFixed(2)} paid to ${name} on ${dateStr} at ${timeStr}. New M-PESA balance is Ksh${user.balance.toFixed(2)}.`;

      showStatus(message);

      setTimeout(() => navigate('/act'), 1800);
    } catch (e) {
      showStatus(e.message || 'Transaction failed', true);
      setSending(false);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="left-content">
      <div className="container">
        {step === 'phone' && (
          <>
            <div className="current-step active">Enter till no.</div>
            <input type="text" className="active" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button className="active" onClick={handlePhoneOk}>OK</button>
          </>
        )}
        {step === 'amount' && (
          <>
            <div className="current-step active">Enter Amount</div>
            <input type="number" className="active" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ksh" />
            <button className="active" onClick={handleAmountOk}>OK</button>
          </>
        )}
        {step === 'name' && (
          <>
            <div className="current-step active">Enter Full Name</div>
            <div className="search-note">Confirm Name (Edit if incorrect)</div>
            <input type="text" className="active" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
            <button className="active" onClick={handleNameOk}>OK</button>
          </>
        )}
        {step === 'options' && (
          <>
            <div className="current-step active">Finalize Transaction</div>
            <button className="active" onClick={handleSend} disabled={sending}>Confirm & Send</button>
          </>
        )}
        <div className={`status-text ${status ? 'active' : ''} ${statusError ? 'error' : ''}`}>{status}</div>
      </div>
    </div>
  );
}

// Pochi Component
function Pochi() {
  return <TillPayment />;
}

// Fund Account Component
function FundAccount() {
  const navigate = useNavigate();
  const [fundAmount, setFundAmount] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [status, setStatus] = useState('');
  const [processing, setProcessing] = useState(false);

  const user = JSON.parse(localStorage.getItem('mledger_user'));

  const updateFee = () => {
    const amt = parseFloat(fundAmount);
    const feeDiv = document.getElementById('feeDisplay');
    if (amt >= 100) {
      const fee = amt * 0.06;
      document.getElementById('stkPrice').innerText = 'Ksh ' + fee.toFixed(2);
      feeDiv.style.display = 'block';
    } else {
      feeDiv.style.display = 'none';
    }
  };

  const initiateFunding = async () => {
    const amt = parseFloat(fundAmount);
    if (isNaN(amt) || amt < 100) {
      setStatus('Minimum funding amount is Ksh 100.00');
      return;
    }

    const stkAmount = Math.ceil(amt * 0.06);
    setProcessing(true);
    setStatus(`Requesting Ksh ${stkAmount} fee from ${paymentPhone}...`);

    try {
      const payRes = await fetch(`${BACKEND_PAYMENT}/api/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: stkAmount, phone_number: paymentPhone })
      });

      const payData = await payRes.json();
      const invoiceId = payData.invoice ? payData.invoice.invoice_id : payData.id;

      if (invoiceId) {
        setStatus('Enter M-Pesa PIN on the phone to pay the service fee.');
        
        const pollTimer = setInterval(async () => {
          try {
            const res = await fetch(`${BACKEND_PAYMENT}/api/status/${invoiceId}`);
            const data = await res.json();
            const state = data.invoice ? data.invoice.state : data.state;

            if (state === 'COMPLETE' || state === 'COMPLETED') {
              clearInterval(pollTimer);
              setStatus('✅ Fee paid! Adding funds to account...');
              
              const fundRes = await fetch(`${SYSTEM_API}/fund`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: user.phone, amount: amt })
              });
              const result = await fundRes.json();
              
              if (fundRes.ok) {
                user.balance = result.newBalance;
                localStorage.setItem('mledger_user', JSON.stringify(user));
                setTimeout(() => navigate('/act'), 3000);
              }
            }
          } catch (e) {
            console.error('Polling error:', e);
          }
        }, 3000);
      } else {
        throw new Error('Failed to trigger STK');
      }
    } catch (err) {
      setStatus('Error: ' + err.message);
      setProcessing(false);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="card" style={{ maxWidth: '380px' }}>
      <h2>Fund Your Account</h2>
      <div className="user-info">Crediting Account: <span style={{ color: '#4CAF50' }}>{user.phone}</span></div>
      
      <label>Amount to Add to Balance (Ksh)</label>
      <input type="number" value={fundAmount} onChange={(e) => { setFundAmount(e.target.value); updateFee(); }} placeholder="Min 100" />
      
      <div id="feeDisplay" className="fee-info">
        Service Fee to Pay: <strong id="stkPrice">Ksh 0.00</strong>
      </div>

      <label>Enter M-Pesa Number for Payment with Funds</label>
      <input type="text" value={paymentPhone || user.phone} onChange={(e) => setPaymentPhone(e.target.value)} placeholder="07xxxxxxxx" />
      
      <button onClick={initiateFunding} disabled={processing}>Pay Fee & Request Funds</button>
      
      <div id="status" style={{ marginTop: '15px', fontSize: '0.85rem', color: '#ccc' }}>{status}</div>
      <a href="/act" style={{ display: 'block', marginTop: '20px', color: '#666', textDecoration: 'none', fontSize: '0.8rem' }}>Go Back</a>
    </div>
  );
}

// Save Contact Component
function SaveContact() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [output, setOutput] = useState('');
  const [saving, setSaving] = useState(false);

  const extractDetails = (msg) => {
    let phoneMatch = msg.match(/\+?\d[\d\s-]{7,15}/);
    let phone = phoneMatch ? phoneMatch[0].replace(/\s+/g, '') : '';
    
    let nameMatch = msg.match(/(?:sent to|to)\s+([^0-9]{2,40})/i);
    let name = 'Unknown';
    
    if (nameMatch) {
      name = nameMatch[1].split(/\s+on\s/i)[0].split(/\s+at\s/i)[0].trim();
    }
    return { phone, name };
  };

  const saveContact = async () => {
    setSaving(true);
    let data = extractDetails(message);

    if (!data.phone && manualPhone) {
      data.phone = manualPhone;
    }

    if (!data.phone) {
      setOutput('❌ No number detected. Please type it in the box above.');
      setSaving(false);
      return;
    }

    try {
      const token = 'CONTACT' + Math.floor(Math.random() * 100000);
      const response = await fetch(`${EXTERNAL_API}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: data.phone,
          name: data.name,
          amount: 0,
          token: token,
          message: 'Failed. Insufficient funds in your M-PESA account.'
        })
      });

      if (response.ok) {
        setOutput(`Contact Saved Successfully ✅\n\nName: ${data.name}\nPhone: ${data.phone}`);
      } else {
        throw new Error();
      }
    } catch (error) {
      setOutput('❌ Connection Error');
    }
    setSaving(false);
  };

  return (
    <div className="container">
      <h3>Save Contact</h3>
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste message here..."></textarea>
      <div style={{ marginTop: '15px', padding: '10px', border: '1px dashed #4CAF50', borderRadius: '6px' }}>
        <label>Enter number manually:</label>
        <input type="text" value={manualPhone} onChange={(e) => setManualPhone(e.target.value)} />
      </div>
      <button onClick={saveContact} disabled={saving}>SAVE CONTACT</button>
      <pre style={{ background: '#000', padding: '15px', marginTop: '15px', whiteSpace: 'pre-wrap', color: '#4CAF50' }}>{output}</pre>
    </div>
  );
}

// Offline Component
function Offline() {
  return (
    <div style={{ textAlign: 'center', padding: '40px' }}>
      <h1 style={{ color: '#ff6b6b' }}>Hakuna Data / No Internet</h1>
      <p>Turn on mobile data or buy a bundle to load messages.</p>
      <p>Safaricom: *544# | Airtel: *544#</p>
      <button onClick={() => window.location.reload()}>Retry / Jaribu Tena</button>
    </div>
  );
}

// Payment Access Component
function PaymentAccess() {
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [processing, setProcessing] = useState(false);

  const handlePayment = async () => {
    if (!phone || phone.length < 10) {
      alert('Please enter a valid phone number');
      return;
    }

    setProcessing(true);
    setStatus('Requesting payment prompt...');

    try {
      const response = await fetch(`${BACKEND_PAYMENT}/api/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 34, phone_number: phone })
      });

      const data = await response.json();
      const invoiceId = data.invoice ? data.invoice.invoice_id : data.id;

      if (invoiceId) {
        setStatus('Please enter your M-Pesa PIN on your phone...');
        
        const pollTimer = setInterval(async () => {
          try {
            const res = await fetch(`${BACKEND_PAYMENT}/api/status/${invoiceId}`);
            const pollData = await res.json();
            const state = pollData.invoice ? pollData.invoice.state : pollData.state;

            if (state === 'COMPLETE' || state === 'COMPLETED') {
              clearInterval(pollTimer);
              setStatus('✅ Payment Received! Redirecting...');
              setTimeout(() => window.location.href = '/act', 2000);
            } else if (state === 'FAILED' || state === 'REJECTED') {
              clearInterval(pollTimer);
              setStatus('❌ Payment cancelled');
              setProcessing(false);
            }
          } catch (e) {
            console.error('Polling error:', e);
          }
        }, 3000);
      }
    } catch (err) {
      setStatus('Error: ' + err.message);
      setProcessing(false);
    }
  };

  return (
    <div className="card">
      <h2>Please after entering your mpesa pin, do not refresh the page<br/>wait until you are redirected</h2>
      <p>Please pay to access <strong>option to create new account</strong></p>
      <span className="price-tag">KES 30.00</span>
      <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter your mpesa number with funds!" />
      <button onClick={handlePayment} disabled={processing}>Pay with M-Pesa</button>
      <div id="status" style={{ marginTop: '20px', padding: '10px', borderRadius: '4px', fontSize: '0.85rem' }}>{status}</div>
    </div>
  );
}

// Main App Component
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Messages />} />
        <Route path="/ksen" element={<Messages />} />
        <Route path="/menu" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/act" element={<ProtectedRoute><SIMToolkit /></ProtectedRoute>} />
        <Route path="/send" element={<ProtectedRoute><SendMoney /></ProtectedRoute>} />
        <Route path="/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
        <Route path="/paybill" element={<ProtectedRoute><Paybill /></ProtectedRoute>} />
        <Route path="/till" element={<ProtectedRoute><TillPayment /></ProtectedRoute>} />
        <Route path="/pochi" element={<ProtectedRoute><Pochi /></ProtectedRoute>} />
        <Route path="/fund" element={<ProtectedRoute><FundAccount /></ProtectedRoute>} />
        <Route path="/se" element={<ProtectedRoute><SaveContact /></ProtectedRoute>} />
        <Route path="/offline" element={<Offline />} />
        <Route path="/pay" element={<PaymentAccess />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App

