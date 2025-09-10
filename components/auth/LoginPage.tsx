
import React, { useState, FormEvent, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '../ui/common';
// FIX: The 'navLinks' export does not exist in constants.ts. It should be 'ALL_NAV_LINKS'.
import { ALL_NAV_LINKS } from '../../constants';
import { api } from '../../services/api';

const AnimatedText: React.FC<{ text: string }> = ({ text }) => {
  return (
    <div className="text-center mb-4 text-cyan-300" style={{ fontFamily: `'Share Tech Mono', monospace` }}>
      {text.split('').map((char, i) => (
        <span key={i} style={{ animation: `glitch-fade-in 0.5s ${i * 0.05}s forwards`, opacity: 0 }}>
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </div>
  );
};


const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [formType, setFormType] = useState<'login' | 'register' | 'forgot' | 'reset' | 'reset-success' | '2fa'>('login');
  
  // State for password reset flow
  const [resetUsername, setResetUsername] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // State for 2FA flow
  const [mfaCode, setMfaCode] = useState('');
  const [mfaInput, setMfaInput] = useState('');
  const [credentialsFor2FA, setCredentialsFor2FA] = useState({ username: '', password: '' });

  
  // FIX: Destructure hasPermission to determine the user's default navigation path.
  const { login, isAuthenticated, user, hasPermission } = useAuth();
  
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Effect to check for a reset token in the URL on component mount
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    if (token) {
      setResetToken(token);
      setFormType('reset');
    }
  }, [location]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
        requestAnimationFrame(() => {
            container.style.setProperty('--mouse-x', `${e.clientX}px`);
            container.style.setProperty('--mouse-y', `${e.clientY}px`);
        });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const handleMouseMove = (e: MouseEvent) => {
        const { width, height, left, top } = card.getBoundingClientRect();
        const x = e.clientX - left;
        const y = e.clientY - top;
        const rotateX = -((y - height / 2) / (height / 2)) * 8;
        const rotateY = ((x - width / 2) / (width / 2)) * 8;

        requestAnimationFrame(() => {
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`;
        });
    };
    const handleMouseLeave = () => {
        requestAnimationFrame(() => {
            card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
        });
    };
    
    card.addEventListener('mousemove', handleMouseMove);
    card.addEventListener('mouseleave', handleMouseLeave);
    
    return () => {
        card.removeEventListener('mousemove', handleMouseMove);
        card.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);


  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Step 1: Check credentials without creating a session
    const credsResult = await api.checkCredentials(username, password);
    
    if (credsResult.success) {
      // Step 2: Credentials are valid, proceed to 2FA
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setMfaCode(code);
      setCredentialsFor2FA({ username, password });
      setFormType('2fa');
      setMfaInput(''); // Clear previous input
    } else {
      setError('Invalid username or password.');
      cardRef.current?.classList.add('animate-shake');
      setTimeout(() => cardRef.current?.classList.remove('animate-shake'), 500);
    }
    
    setLoading(false);
  };
  
  const handle2FASubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mfaInput === mfaCode) {
        // Step 3: 2FA code is correct, now perform the actual login
        const result = await login(credentialsFor2FA.username, credentialsFor2FA.password);
        if (!result.success) {
            // This case is unlikely if checkCredentials passed, but good to handle
            setFormType('login');
            setError(result.message || 'An unexpected error occurred during final login.');
        }
        // On success, AuthContext change will trigger re-render and navigation.
    } else {
        setError('Invalid verification code.');
        cardRef.current?.classList.add('animate-shake');
        setTimeout(() => cardRef.current?.classList.remove('animate-shake'), 500);
    }
    setLoading(false);
  };
  
  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setLoading(true);
    const result = await api.requestPasswordReset(resetUsername);
    setLoading(false);
    if (result.success) {
      setResetMessage(result.message);
    } else {
      setError(result.message);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetToken) return;
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }
    setError('');
    setResetMessage('');
    setLoading(true);
    const result = await api.resetPassword(resetToken, newPassword);
    setLoading(false);
    if (result.success) {
      setFormType('reset-success');
      navigate('/login', { replace: true });
    } else {
      setError(result.message);
      cardRef.current?.classList.add('animate-shake');
      setTimeout(() => cardRef.current?.classList.remove('animate-shake'), 500);
    }
  };
  
  if (isAuthenticated && user) {
    // FIX: 'navLinks' is not correct. We need to filter ALL_NAV_LINKS based on user permissions to find the correct default path.
    const userNavLinks = ALL_NAV_LINKS.filter(link => hasPermission(link.permission));
    const defaultPath = userNavLinks[0]?.path || '/dashboard';
    return <Navigate to={defaultPath} />;
  }
  
  const renderForm = () => {
      switch(formType) {
          case 'login':
              return (
                <form onSubmit={handleLoginSubmit} className="space-y-6">
                    <div className="animate-slide-in" style={{ animationDelay: '200ms'}}>
                        <Input id="username" label="Username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required disabled={loading} placeholder="Enter operator ID..."/>
                    </div>
                    <div className="animate-slide-in" style={{ animationDelay: '300ms'}}>
                        <Input id="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={loading} placeholder="Enter security key..."/>
                    </div>

                    {error && <p className="text-red-400 text-sm text-center animate-pulse">{error}</p>}
                    
                    <div className="animate-slide-in" style={{ animationDelay: '400ms'}}>
                        <Button type="submit" className={`w-full ${loading ? 'is-loading' : ''}`} disabled={loading}>
                            <span className="button-text">{loading ? 'Authenticating...' : 'Access System'}</span>
                        </Button>
                    </div>

                    <div className="text-center text-sm text-gray-400 animate-slide-in" style={{ animationDelay: '500ms'}}>
                        <button type="button" onClick={() => { setFormType('register'); setError(''); setResetMessage('') }} className="hover:text-cyan-300 transition">Register</button> | <button type="button" onClick={() => { setFormType('forgot'); setError(''); setResetMessage('') }} className="hover:text-cyan-300 transition">Forgot Key</button>
                    </div>
                </form>
              );
          case '2fa':
              return (
                  <form onSubmit={handle2FASubmit} className="space-y-4">
                      <div className="animate-slide-in" style={{animationDelay: '100ms'}}>
                          <h3 className="text-center text-lg font-bold text-cyan-300">Two-Factor Authentication</h3>
                          <p className="text-center text-sm text-gray-300 mt-1">Enter the verification code to continue.</p>
                      </div>

                      <div className="animate-slide-in text-center bg-gray-900/50 border-2 border-cyan-500/50 rounded-md py-3" style={{animationDelay: '200ms'}}>
                          <p className="text-gray-400 text-sm">Your mock verification code is:</p>
                          <p className="text-3xl font-mono tracking-widest text-white">{mfaCode}</p>
                      </div>
                      
                      <div className="animate-slide-in" style={{animationDelay: '300ms'}}>
                          <Input
                              id="mfa-code"
                              label="Verification Code"
                              type="text"
                              value={mfaInput}
                              onChange={e => setMfaInput(e.target.value)}
                              required
                              disabled={loading}
                              placeholder="Enter 6-digit code..."
                              autoComplete="one-time-code"
                          />
                      </div>
                      
                      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                      
                      <div className="animate-slide-in" style={{animationDelay: '400ms'}}>
                          <Button type="submit" className="w-full" disabled={loading}>
                              {loading ? 'Verifying...' : 'Verify & Log In'}
                          </Button>
                      </div>
                      <div className="animate-slide-in" style={{animationDelay: '500ms'}}>
                          <Button type="button" onClick={() => { setFormType('login'); setError(''); }} variant="secondary" className="w-full">
                              Cancel
                          </Button>
                      </div>
                  </form>
              );
          case 'register':
              return (
                  <div className="text-center text-gray-300 space-y-4 animate-slide-in">
                      <p>Registration feature is currently handled by system administrators.</p>
                      <p>Please contact support to create an account.</p>
                      <Button onClick={() => setFormType('login')} variant="secondary" className="w-full">Back to Login</Button>
                  </div>
              );
          case 'forgot':
              return (
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                      <div className="animate-slide-in" style={{animationDelay: '100ms'}}>
                        <p className="text-center text-gray-300">Enter your username to receive reset instructions.</p>
                      </div>
                      <div className="animate-slide-in" style={{animationDelay: '200ms'}}>
                        <Input id="reset-username" label="Username" type="text" value={resetUsername} onChange={(e) => setResetUsername(e.target.value)} required disabled={loading} />
                      </div>
                      
                      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                      {resetMessage && <p className="text-green-300 text-sm text-center">{resetMessage}</p>}

                      <div className="animate-slide-in" style={{animationDelay: '300ms'}}>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? 'Sending...' : 'Request Reset'}
                        </Button>
                      </div>
                      <div className="animate-slide-in" style={{animationDelay: '400ms'}}>
                        <Button type="button" onClick={() => setFormType('login')} variant="secondary" className="w-full">Back to Login</Button>
                      </div>
                  </form>
              );
          case 'reset':
              return (
                  <form onSubmit={handleResetSubmit} className="space-y-4">
                      <div className="animate-slide-in" style={{animationDelay: '100ms'}}>
                        <h3 className="text-center text-lg font-bold text-cyan-300">Set New Password</h3>
                      </div>
                      <div className="animate-slide-in" style={{animationDelay: '200ms'}}>
                        <Input id="new-password" label="New Password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required disabled={loading} />
                      </div>
                       <div className="animate-slide-in" style={{animationDelay: '300ms'}}>
                        <Input id="confirm-password" label="Confirm New Password" type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} required disabled={loading} />
                      </div>

                      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                      
                      <div className="animate-slide-in" style={{animationDelay: '400ms'}}>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? 'Resetting...' : 'Set New Password'}
                        </Button>
                      </div>
                  </form>
              );
          case 'reset-success':
              return (
                  <div className="text-center text-gray-300 space-y-4 animate-slide-in">
                      <h3 className="text-xl font-bold text-green-400">Password Reset Successful</h3>
                      <p>You can now log in with your new credentials.</p>
                      <Button 
                          onClick={() => {
                            setFormType('login');
                            setResetMessage('');
                          }} 
                          className="w-full"
                      >
                          Proceed to Login
                      </Button>
                  </div>
              );
      }
  }


  return (
    <div ref={containerRef} className="min-h-screen flex items-center justify-center bg-gray-900 p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-cyan animate-bg-scroll z-0"></div>
        <div className="absolute inset-0 bg-spotlight z-0"></div>
        <style>{`
            .bg-grid-cyan {
                background-image:
                    linear-gradient(to right, rgba(0, 255, 255, 0.1) 1px, transparent 1px),
                    linear-gradient(to bottom, rgba(0, 255, 255, 0.1) 1px, transparent 1px);
                background-size: 40px 40px;
            }
            .bg-spotlight {
                background: radial-gradient(600px circle at var(--mouse-x) var(--mouse-y), rgba(0, 255, 255, 0.15), transparent 80%);
            }
            @keyframes bg-scroll {
                0% { background-position: 0 0; }
                100% { background-position: -40px -40px; }
            }
            .animate-bg-scroll {
                animation: bg-scroll 2s linear infinite;
            }
            
            .animate-glitch {
                position: relative;
                text-shadow: 0 0 5px #0ff, 0 0 10px #0ff;
            }
            .animate-glitch::before,
            .animate-glitch::after {
                content: attr(data-text);
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: transparent;
                overflow: hidden;
            }
            .animate-glitch::before {
                left: 2px;
                text-shadow: -2px 0 #f0f;
                animation: glitch-anim-1 2.5s infinite linear alternate-reverse;
            }
            .animate-glitch::after {
                left: -2px;
                text-shadow: 2px 0 #0ff;
                animation: glitch-anim-2 1.5s infinite linear alternate-reverse;
            }

            @keyframes glitch-anim-1 {
                0% { clip-path: inset(32% 0 65% 0); transform: translate(0, 0); }
                5% { clip-path: inset(15% 0 75% 0); transform: translate(2px, -1px); }
                10% { clip-path: inset(40% 0 58% 0); transform: translate(-2px, 1px); }
                15% { clip-path: inset(80% 0 10% 0); transform: translate(1px, -2px) scale(1.01); }
                20% { clip-path: inset(25% 0 70% 0); transform: translate(-1px, 2px); }
                25% { clip-path: inset(5% 0 92% 0); transform: translate(3px, 0px); }
                30% { clip-path: inset(50% 0 45% 0); transform: translate(-3px, -1px); }
                35% { clip-path: inset(70% 0 20% 0); transform: translate(1px, 1px); }
                40% { clip-path: inset(90% 0 8% 0); transform: translate(-2px, 2px) scale(0.99); }
                45% { clip-path: inset(10% 0 88% 0); transform: translate(2px, -2px); }
                50% { clip-path: inset(35% 0 60% 0); transform: translate(-1px, 0); }
                55% { clip-path: inset(75% 0 15% 0); transform: translate(0, 3px); }
                60% { clip-path: inset(20% 0 78% 0); transform: translate(2px, -3px); }
                65% { clip-path: inset(60% 0 35% 0); transform: translate(-2px, 0); }
                70% { clip-path: inset(85% 0 5% 0); transform: translate(1px, 2px) scale(1.02); }
                75% { clip-path: inset(30% 0 68% 0); transform: translate(0, -2px); }
                80% { clip-path: inset(55% 0 40% 0); transform: translate(-3px, 1px); }
                85% { clip-path: inset(5% 0 90% 0); transform: translate(3px, -1px); }
                90% { clip-path: inset(45% 0 52% 0); transform: translate(0, 2px); }
                95% { clip-path: inset(78% 0 12% 0); transform: translate(-1px, -2px); }
                100% { clip-path: inset(22% 0 75% 0); transform: translate(1px, 0); }
            }
            @keyframes glitch-anim-2 {
                0% { clip-path: inset(78% 0 12% 0); transform: translate(0, 0); }
                5% { clip-path: inset(45% 0 52% 0); transform: translate(-2px, 1px); }
                10% { clip-path: inset(5% 0 90% 0); transform: translate(2px, -1px); }
                15% { clip-path: inset(55% 0 40% 0); transform: translate(-1px, 2px) scale(0.98); }
                20% { clip-path: inset(30% 0 68% 0); transform: translate(1px, -2px); }
                25% { clip-path: inset(85% 0 5% 0); transform: translate(-3px, 0); }
                30% { clip-path: inset(60% 0 35% 0); transform: translate(3px, 1px); }
                35% { clip-path: inset(20% 0 78% 0); transform: translate(-1px, -1px); }
                40% { clip-path: inset(75% 0 15% 0); transform: translate(2px, -2px) scale(1.01); }
                45% { clip-path: inset(35% 0 60% 0); transform: translate(-2px, 2px); }
                50% { clip-path: inset(10% 0 88% 0); transform: translate(1px, 0); }
                55% { clip-path: inset(90% 0 8% 0); transform: translate(0, -3px); }
                60% { clip-path: inset(70% 0 20% 0); transform: translate(-2px, 3px); }
                65% { clip-path: inset(50% 0 45% 0); transform: translate(2px, 0); }
                70% { clip-path: inset(5% 0 92% 0); transform: translate(-1px, -2px) scale(0.99); }
                75% { clip-path: inset(25% 0 70% 0); transform: translate(0, 2px); }
                80% { clip-path: inset(80% 0 10% 0); transform: translate(3px, -1px); }
                85% { clip-path: inset(40% 0 58% 0); transform: translate(-3px, 1px); }
                90% { clip-path: inset(15% 0 75% 0); transform: translate(0, -2px); }
                95% { clip-path: inset(32% 0 65% 0); transform: translate(1px, 2px); }
                100% { clip-path: inset(68% 0 30% 0); transform: translate(-1px, 0); }
            }

            @keyframes glitch-fade-in {
              0% { opacity: 0; text-shadow: 2px 2px #f0f, -2px -2px #0ff; }
              50% { opacity: 0.5; text-shadow: -2px 2px #f0f, 2px -2px #0ff; }
              100% { opacity: 1; text-shadow: none; }
            }
            
            @keyframes slide-in {
                from { opacity: 0; transform: translateY(15px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .animate-slide-in {
                opacity: 0;
                animation: slide-in 0.5s forwards ease-out;
            }
            
            .is-loading .button-text {
                color: transparent;
            }
            .is-loading::after {
                content: '';
                position: absolute;
                top: 0;
                left: -150%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(0, 255, 255, 0.5), transparent);
                animation: scan 1.5s infinite linear;
            }
             @keyframes scan {
                from { left: -100%; }
                to { left: 150%; }
            }

            @keyframes shake {
                0%, 100% { transform: translateX(0) perspective(1000px); }
                10%, 30%, 50%, 70%, 90% { transform: translateX(-5px) perspective(1000px); }
                20%, 40%, 60%, 80% { transform: translateX(5px) perspective(1000px); }
            }
            .animate-shake {
                animation: shake 0.5s ease-in-out;
            }

        `}</style>
      <div ref={cardRef} className="w-full max-w-md space-y-8 bg-gray-800/60 border border-cyan-500/30 p-8 rounded-lg shadow-[0_0_40px_rgba(0,255,255,0.4)] backdrop-blur-md z-10 transition-transform duration-100" style={{ transformStyle: "preserve-3d" }}>
        <div>
          <h1 data-text="CHROMETECH" className="text-center text-4xl font-extrabold text-cyan-400 tracking-wider animate-glitch">
            CHROMETECH
          </h1>
          <AnimatedText text="> Access Grid_08: Authentication Required" />
        </div>
        
        {renderForm()}
        
      </div>
    </div>
  );
};

export default LoginPage;