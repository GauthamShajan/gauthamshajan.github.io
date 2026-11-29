import React, { useState, useEffect, useRef, useMemo, memo } from 'react';
import { 
  Code2, 
  Palette, 
  Sparkles, 
  ExternalLink, 
  Check, 
  Copy, 
  X, 
  Layers, 
  Send, 
  Cpu, 
  Layout, 
  Terminal, 
  Eye, 
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

const SPLINE_SCENE_URL = 'https://prod.spline.design/oHnPfrlO3kDJwXJg/scene.splinecode';

// High-performance ambient background
const FixedSplineBackground = memo(() => {
  const containerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    // Load Spline runtime script dynamically with fallback
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/@splinetool/viewer@1.9.18/build/spline-viewer.js';
    script.type = 'module';
    script.async = true;

    script.onload = () => {
      if (!isMounted) return;
      setLoaded(true);
    };

    script.onerror = () => {
      console.warn('Spline runtime failed to load; using ambient fallback glow.');
      if (isMounted) setLoaded(true);
    };

    document.head.appendChild(script);

    // Fallback timer to ensure content displays even on slow network connections
    const timer = setTimeout(() => {
      if (isMounted) setLoaded(true);
    }, 1200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden flex items-center justify-center pointer-events-none md:pointer-events-auto">
      {/* Optimized Ambient Glow Lights */}
      <div 
        className={`absolute w-[300px] sm:w-[700px] h-[300px] sm:h-[700px] bg-cyan-500/20 rounded-full blur-[100px] sm:blur-[140px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ease-out ${
          loaded ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
        }`} 
      />
      <div 
        className={`absolute w-[250px] sm:w-[600px] h-[250px] sm:h-[600px] bg-indigo-500/20 rounded-full blur-[110px] sm:blur-[150px] top-1/3 left-1/2 -translate-x-1/2 transition-all duration-1000 delay-200 ease-out ${
          loaded ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
        }`} 
      />

      {/* Interactive Canvas Container */}
      <div 
        ref={containerRef} 
        className={`w-full h-full transition-all duration-1000 ease-out ${
          loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <spline-viewer 
          url={SPLINE_SCENE_URL} 
          style={{ width: '100%', height: '100%', display: 'block' }} 
        />
      </div>
    </div>
  );
});

export default function App() {
  const [activeTab, setActiveTab] = useState('all');
  const [selectedDesignProject, setSelectedDesignProject] = useState(null);
  const [selectedCodeProject, setSelectedCodeProject] = useState(null);
  const [copiedColor, setCopiedColor] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', projectType: 'fullstack', message: '' });

  const handleCopyColor = (hex) => {
    try {
      navigator.clipboard.writeText(hex);
    } catch (e) {
      // Fallback copy execution
      const el = document.createElement('textarea');
      el.value = hex;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedColor(hex);
    setTimeout(() => setCopiedColor(null), 2000);
  };

  const projects = useMemo(() => [
    {
      id: 'brand-identity-apex',
      type: 'design',
      title: 'Aura Dynamics — Brand Identity & Visual System',
      category: 'Brand & UI/UX Design',
      shortDesc: 'Complete visual identity, logo mark, color system, typography scale, and branded product assets for a high-tech AI startup.',
      impact: 'Elevated brand credibility, resulting in a 180% increase in lead conversion and successful Series A pitch presentation.',
      thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=75',
      tags: ['Logo Design', 'Visual Identity', 'Brand Guidelines', 'Asset Creation'],
      brandDetails: {
        client: 'Aura Dynamics Tech',
        year: '2025',
        role: 'Lead Brand Identity Designer.',
        overview: '1000 Aura Dynamics needed a powerful, modern, and memorable visual brand identity that communicated cutting-edge innovation while retaining trust and human warmth for enterprise software applications.',
        logos: [
          { name: 'Primary Dark Logo', type: 'dark', bg: 'bg-slate-900', text: 'text-white', iconColor: 'from-cyan-400 to-indigo-500' },
          { name: 'Light Theme Monogram', type: 'light', bg: 'bg-slate-100', text: 'text-slate-900', iconColor: 'from-indigo-600 to-cyan-500' },
          { name: 'Icon Mark / Glyph', type: 'icon', bg: 'bg-slate-950', text: 'text-cyan-400', iconColor: 'from-emerald-400 to-cyan-500' }
        ],
        colors: [
          { name: 'Cyber Cyan', hex: '#06B6D4', usage: 'Primary Brand Accent' },
          { name: 'Electric Indigo', hex: '#6366F1', usage: 'Gradient & Secondary' },
          { name: 'Obsidian Deep', hex: '#090D16', usage: 'Core Dark Background' },
          { name: 'Nebula Purple', hex: '#A855F7', usage: 'Highlight & Alerts' },
          { name: 'Muted Slate', hex: '#64748B', usage: 'Body Typography' }
        ],
        typography: [
          { name: 'Syne Bold', usage: 'Headings & Hero Brand Copy', sample: 'Empowering Next-Gen AI Software' },
          { name: 'Plus Jakarta Sans', usage: 'UI Controls, Body & Subheadings', sample: 'Designed for high performance and seamless user experience.' },
          { name: 'Fira Code', usage: 'Developer Documentation & Monospace Data', sample: 'const aura = new AIBrandEngine();' }
        ],
        mockups: [
          { title: 'Brand Guidelines Manual', desc: 'Comprehensive print & digital guidelines', image: 'https://images.unsplash.com/photo-1542744094-3a31216994c5?auto=format&fit=crop&w=600&q=75' },
          { title: 'Stationery & Merchandise', desc: 'Business cards and packaging design', image: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=600&q=75' },
          { title: 'Social Banners & Ad Templates', desc: 'Cohesive multi-platform graphics', image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=75' }
        ]
      }
    },
    {
      id: 'fullstack-saas-nexus',
      type: 'code',
      title: 'DevPulse — Real-Time Telemetry & Monitoring System',
      category: 'Software & Full-Stack',
      shortDesc: 'Enterprise web application for real-time cloud instance metrics, WebSocket live streaming, and automated anomaly alerts.',
      impact: 'Reduced mean time to detection (MTTD) by 45% and handled 10,000+ live telemetry events per second.',
      thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=75',
      tags: ['React', 'Node.js', 'WebSockets', 'PostgreSQL', 'Tailwind CSS'],
      demoUrl: '#',
      githubUrl: '#',
      architecture: [
        'React frontend with optimized custom Canvas rendering for live metric charts.',
        'Node.js & Express backend using WebSockets (Socket.io) for sub-50ms data updates.',
        'PostgreSQL database optimized with timescale partition indexes.'
      ]
    },
    {
      id: 'fullstack-ai-editor',
      type: 'code',
      title: 'ScribeFlow — Collaborative Markdown & AI Writer',
      category: 'Software & Full-Stack',
      shortDesc: 'A rich collaborative text platform with real-time multiplayer editing, LLM prompt suggestions, and dynamic PDF export.',
      impact: 'Used by over 2,500 active writers with 99.9% uptime across production clusters.',
      thumbnail: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=800&q=75',
      tags: ['React', 'TypeScript', 'Tailwind', 'Node.js', 'OpenAI API'],
      demoUrl: '#',
      githubUrl: '#',
      architecture: [
        'CRDT operational transformation logic for latency-free multiplayer editing.',
        'Custom Tailwind CSS design tokens with rich light and dark theme switching.',
        'Serverless REST endpoint pipeline with streaming AI completion buffers.'
      ]
    },
    {
      id: 'brand-identity-fintech',
      type: 'design',
      title: 'Vaultic — Modern Crypto & Fintech Visual Identity',
      category: 'Brand & UI/UX Design',
      shortDesc: 'Minimalist logo mark, geometric icon glyphs, dark UI design tokens, and promotional deck graphics for a DeFi platform.',
      impact: 'Helped secure over $1.2M in seed capital with a sleek, enterprise-grade brand presence.',
      thumbnail: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=800&q=75',
      tags: ['Fintech Design', '3D Asset Rendering', 'Logo Design', 'Figma'],
      brandDetails: {
        client: 'Vaultic Protocol',
        year: '2026',
        role: 'Brand Lead',
        overview: 'Vaultic requested an ultra-clean visual mark that symbolizes security, speed, and modern cryptographic trust without relying on generic blockchain imagery.',
        logos: [
          { name: 'Dark Theme Vector', type: 'dark', bg: 'bg-slate-950', text: 'text-emerald-400', iconColor: 'from-emerald-400 to-teal-500' },
          { name: 'Light Theme Monogram', type: 'light', bg: 'bg-white', text: 'text-slate-900', iconColor: 'from-teal-600 to-emerald-500' }
        ],
        colors: [
          { name: 'Vault Emerald', hex: '#10B981', usage: 'Security Accent' },
          { name: 'Deep Cyber Charcoal', hex: '#0B0F17', usage: 'Background Surface' },
          { name: 'Titanium White', hex: '#F8FAFC', usage: 'High Contrast Text' }
        ],
        typography: [
          { name: 'Space Grotesk', usage: 'Brand Title & Numbers', sample: 'Vaultic 2.0 Secure DeFi Protocol' },
          { name: 'Inter', usage: 'Interface Typography', sample: 'Verify transactions with precision.' }
        ],
        mockups: [
          { title: 'Mobile Wallet UI Kit', desc: 'Full custom icon set & interface styling', image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=75' }
        ]
      }
    }
  ], []);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (activeTab === 'all') return true;
      if (activeTab === 'code') return p.type === 'code';
      if (activeTab === 'design') return p.type === 'design';
      return true;
    });
  }, [projects, activeTab]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setFormSubmitted(true);
    setTimeout(() => {
      setFormSubmitted(false);
      setFormData({ name: '', email: '', projectType: 'fullstack', message: '' });
    }, 4000);
  };

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100 font-sans antialiased selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      
      {/* 3D Spline Canvas Background */}
      <FixedSplineBackground />

      <nav className="sticky top-0 z-40 bg-[#07090e]/85 backdrop-blur-md border-b border-slate-800/80 pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-500 p-[1.5px] shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Terminal className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Gautham Shajan
              </span>
              <span className="block text-xs font-mono text-cyan-400/90 tracking-wider">DEV & BRAND DESIGNER</span>
            </div>
          </a>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#projects" className="hover:text-cyan-400 transition-colors">Projects</a>
            <a href="#services" className="hover:text-cyan-400 transition-colors">Services</a>
            <a href="#skills" className="hover:text-cyan-400 transition-colors">Skills</a>
            <a href="#contact" className="hover:text-cyan-400 transition-colors">Contact</a>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <a 
              href="#contact" 
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition-all hover:scale-[1.02] active:scale-95"
            >
              Work With Me
            </a>
          </div>

          {/* Mobile Toggle */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            className="md:hidden p-2 text-slate-400 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <div className="space-y-1.5"><div className="w-6 h-0.5 bg-slate-300"></div><div className="w-6 h-0.5 bg-slate-300"></div></div>}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pt-2 pb-6 bg-slate-950/95 border-b border-slate-800 space-y-3">
            <a href="#projects" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300 hover:text-cyan-400">Projects</a>
            <a href="#services" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300 hover:text-cyan-400">Services</a>
            <a href="#skills" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300 hover:text-cyan-400">Skills</a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300 hover:text-cyan-400">Contact</a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="inline-block w-full text-center py-3 rounded-xl bg-cyan-500 text-black font-semibold">Hire Me</a>
          </div>
        )}
      </nav>

      <section className="relative pt-16 pb-28 md:pt-28 md:pb-40 z-10 pointer-events-none">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/90 border border-slate-800 mb-8 shadow-lg pointer-events-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-mono text-slate-300 tracking-wide uppercase">Available for Contract & Full-Time Roles</span>
          </div>

          <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white leading-[1.1] mb-6 drop-shadow-md">
            Gautham Shajan
          </h1>

          <p className="text-2xl sm:text-3xl font-semibold bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent mb-8 drop-shadow">
            Full-Stack Software Engineer & Technical Consultant
          </p>

          <p className="text-base sm:text-xl text-slate-200 leading-relaxed mb-10 max-w-3xl mx-auto font-normal bg-slate-950/90 md:bg-slate-950/70 p-5 rounded-2xl border border-white/10 shadow-2xl pointer-events-auto">
            Full-stack developer building scalable web apps, real-time architectures, and custom brand identity systems. Freelancing on Upwork and available for high-impact software engineering roles or contract projects.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pointer-events-auto">
            <a 
              href="#contact" 
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-cyan-500/25 flex items-center gap-2 group transition-all hover:scale-105"
            >
              <span>Hire / Work With Me</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>

            <a 
              href="#projects" 
              className="px-8 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 font-semibold text-sm flex items-center gap-2 shadow-xl transition-all"
            >
              <Code2 className="w-4 h-4 text-cyan-400" />
              <span>View Portfolio Projects</span>
            </a>
          </div>

          <div className="mt-16 pt-8 border-t border-slate-800/80 max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-3 gap-6 bg-slate-950/80 p-6 rounded-2xl border border-white/5 pointer-events-auto">
            <div>
              <p className="text-2xl font-bold text-white font-mono">5+ Years</p>
              <p className="text-xs text-slate-400">Engineering Experience</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">20+ Delivered</p>
              <p className="text-xs text-slate-400">Web Apps & Visual Systems</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-2xl font-bold text-cyan-400 font-mono">Full-Stack + Design</p>
              <p className="text-xs text-slate-400">Hybrid Problem Solver</p>
            </div>
          </div>

        </div>
      </section>

      <section id="projects" className="py-20 relative z-10 border-t border-slate-800 bg-slate-950/80 pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-semibold uppercase tracking-widest mb-2">
                <Sparkles className="w-4 h-4" />
                <span>Portfolio Case Studies</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Featured Work & Engineering
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'all' 
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Projects
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  activeTab === 'code' 
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Software & Full-Stack
              </button>
              <button
                onClick={() => setActiveTab('design')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  activeTab === 'design' 
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Brand & UI/UX Design
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredProjects.map((project) => (
              <div 
                key={project.id}
                className="group relative rounded-2xl bg-slate-900/80 border border-slate-800/90 hover:border-slate-700 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                    <img 
                      src={project.thumbnail} 
                      alt={project.title} 
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                    
                    <div className="absolute top-4 left-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        project.type === 'design' 
                          ? 'bg-purple-950/90 border-purple-500/30 text-purple-300' 
                          : 'bg-cyan-950/90 border-cyan-500/30 text-cyan-300'
                      }`}>
                        {project.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors mb-2">
                      {project.title}
                    </h3>
                    
                    <p className="text-sm text-slate-300 leading-relaxed mb-4">
                      {project.shortDesc}
                    </p>

                    <div className="mb-6 p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-slate-300">
                        <span className="font-semibold text-white">Impact: </span>
                        {project.impact}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-6">
                      {project.tags.map((tag, idx) => (
                        <span 
                          key={idx} 
                          className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 text-xs font-mono border border-slate-700/50"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-6 pt-0 mt-auto">
                  {project.type === 'design' ? (
                    <button 
                      onClick={() => setSelectedDesignProject(project)}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Open Interactive Design Case Study</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setSelectedCodeProject(project)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors border border-slate-700/50"
                      >
                        <Cpu className="w-4 h-4 text-cyan-400" />
                        <span>Architecture</span>
                      </button>
                      <a 
                        href="#" 
                        className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Live Demo</span>
                      </a>
                    </div>
                  )}
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>

      {selectedDesignProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 overflow-y-auto bg-black/85 pointer-events-auto">
          <div className="relative w-full max-w-5xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            
            <div className="sticky top-0 z-20 px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{selectedDesignProject.title}</h3>
                  <p className="text-xs text-slate-400">{selectedDesignProject.brandDetails.client} • {selectedDesignProject.brandDetails.year}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDesignProject(null)}
                className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto space-y-12">
              <div>
                <h4 className="text-xs font-mono uppercase text-cyan-400 tracking-wider mb-2">Project Brief & Strategic Role</h4>
                <p className="text-slate-300 text-base leading-relaxed">
                  {selectedDesignProject.brandDetails.overview}
                </p>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-mono uppercase text-cyan-400 tracking-wider">Primary Logo & Icon Marks</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {selectedDesignProject.brandDetails.logos.map((logo, idx) => (
                    <div key={idx} className={`p-6 rounded-2xl ${logo.bg} border border-slate-800 flex flex-col items-center justify-center min-h-[160px] text-center shadow-lg relative group`}>
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${logo.iconColor} mb-3 flex items-center justify-center shadow-md`}>
                        <Layers className="w-6 h-6 text-slate-950" />
                      </div>
                      <span className={`text-sm font-bold tracking-tight ${logo.text}`}>AURA</span>
                      <span className="text-[10px] text-slate-400 mt-2 font-mono uppercase">{logo.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase text-cyan-400 tracking-wider">Interactive Color Palette</h4>
                  {copiedColor && (
                    <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
                      <Check className="w-3.5 h-3.5" /> Copied {copiedColor} to clipboard!
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {selectedDesignProject.brandDetails.colors.map((color, idx) => (
                    <div 
                      key={idx}
                      onClick={() => handleCopyColor(color.hex)}
                      className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer group transition-all"
                    >
                      <div 
                        className="w-full h-16 rounded-xl mb-3 border border-white/10 shadow-inner flex items-center justify-center"
                        style={{ backgroundColor: color.hex }}
                      >
                        <Copy className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                      </div>
                      <p className="text-xs font-bold text-white">{color.name}</p>
                      <p className="text-[11px] font-mono text-cyan-400">{color.hex}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{color.usage}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-mono uppercase text-cyan-400 tracking-wider">Typography System</h4>
                <div className="space-y-3">
                  {selectedDesignProject.brandDetails.typography.map((type, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white font-mono">{type.name}</span>
                        <span className="text-[10px] text-slate-400">{type.usage}</span>
                      </div>
                      <p className="text-base sm:text-lg text-slate-200 font-medium">
                        {type.sample}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-mono uppercase text-cyan-400 tracking-wider">Visual Assets & Brand Applications</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {selectedDesignProject.brandDetails.mockups.map((mockup, idx) => (
                    <div key={idx} className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden group">
                      <div className="aspect-video w-full overflow-hidden bg-slate-950">
                        <img 
                          src={mockup.image} 
                          alt={mockup.title} 
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      </div>
                      <div className="p-4">
                        <h5 className="text-xs font-bold text-white">{mockup.title}</h5>
                        <p className="text-[11px] text-slate-400 mt-0.5">{mockup.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div className="p-4 bg-slate-900 border-t border-slate-800 text-right">
              <button 
                onClick={() => setSelectedDesignProject(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Close Case Study
              </button>
            </div>

          </div>
        </div>
      )}

      {selectedCodeProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 pointer-events-auto">
          <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <Code2 className="w-6 h-6 text-cyan-400" />
                <h3 className="text-lg font-bold text-white">{selectedCodeProject.title}</h3>
              </div>
              <button onClick={() => setSelectedCodeProject(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs font-mono uppercase text-cyan-400 tracking-wider mb-3">Architecture & Technical Highlights</p>
            <ul className="space-y-3 mb-8">
              {selectedCodeProject.architecture.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-300 bg-slate-900 p-3 rounded-xl border border-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setSelectedCodeProject(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <section id="services" className="py-20 relative z-10 border-t border-slate-800 bg-slate-950/80 pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase text-cyan-400 tracking-widest mb-2">Capabilities & Offerings</h2>
            <p className="text-3xl font-bold text-white tracking-tight">How I Can Build Value for Your Business</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-cyan-500/40 transition-all duration-300 group shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Layout className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Full-Stack Web Applications</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                End-to-end custom web applications built with React, Node.js, and modern databases. Clean code, scalable architecture, and responsive UX.
              </p>
            </div>

            <div className="p-8 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-purple-500/40 transition-all duration-300 group shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Palette className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Logo & Brand Visual Identity</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Distinctive logo marks, color palettes, typography specs, and branded social assets designed to give startups an instant enterprise-grade image.
              </p>
            </div>

            <div className="p-8 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-indigo-500/40 transition-all duration-300 group shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">API Architecture & Performance</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                REST & WebSocket backend services, database schema design, and frontend render optimizations for speed and efficiency.
              </p>
            </div>
          </div>

        </div>
      </section>

      <section id="skills" className="py-16 relative z-10 border-t border-slate-800 bg-slate-950/90 pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            
            <div>
              <h2 className="text-xs font-mono uppercase text-cyan-400 tracking-wider mb-2">Technical & Creative Toolkit</h2>
              <h3 className="text-3xl font-bold text-white tracking-tight mb-4">Crafting robust code & pixel-perfect designs</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                I combine modern JavaScript frameworks with professional design suites to take products from raw concept to high-scale production deployment.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs font-mono text-cyan-400 mb-2">DEVELOPMENT</p>
                <ul className="text-xs text-slate-300 space-y-1.5 font-medium">
                  <li>• React / Next.js</li>
                  <li>• TypeScript / ES6+</li>
                  <li>• Node.js & Express</li>
                  <li>• PostgreSQL / Tailwind</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs font-mono text-purple-400 mb-2">BRAND & DESIGN</p>
                <ul className="text-xs text-slate-300 space-y-1.5 font-medium">
                  <li>• Vector Logo Design</li>
                  <li>• Visual Identity Systems</li>
                  <li>• Figma UI/UX Specs</li>
                  <li>• Asset Mockups</li>
                </ul>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section id="contact" className="py-20 relative z-10 border-t border-slate-800 bg-slate-950/95 pointer-events-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white tracking-tight mb-3">Let's Work Together</h2>
            <p className="text-slate-400 text-sm">Have a software engineering role or custom design project in mind? Send a direct message.</p>
          </div>

          <div className="p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl">
            {formSubmitted ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white">Message Sent Successfully!</h3>
                <p className="text-xs text-slate-400">Thank you for reaching out. I will get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-mono text-slate-300 mb-2 uppercase">Your Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="Jane Doe"
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-slate-300 mb-2 uppercase">Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="jane@company.com"
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-2 uppercase">Project Scope / Engagement</label>
                  <select 
                    value={formData.projectType}
                    onChange={(e) => setFormData({...formData, projectType: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                  >
                    <option value="fullstack">Full-Stack Web Development</option>
                    <option value="brand">Logo & Brand Identity System</option>
                    <option value="both">Hybrid (Software + Brand Design)</option>
                    <option value="fulltime">Full-Time Engineering Role</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-2 uppercase">Project Details / Message</label>
                  <textarea 
                    rows="4"
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                    placeholder="Tell me a bit about your timeline, goals, or role..."
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                  ></textarea>
                </div>

                <button 
                  type="submit"
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </button>

              </form>
            )}
          </div>

        </div>
      </section>

      <footer className="py-8 border-t border-slate-900 text-center text-xs text-slate-500 relative z-10 bg-slate-950 pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Gautham Shajan. Built with React & Tailwind CSS.</p>
          <div className="flex gap-6 text-slate-400">
            <a href="#" className="hover:text-cyan-400 transition-colors">GitHub</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">LinkedIn</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Upwork</a>
          </div>
        </div>
      </footer>

    </div>
  );
}