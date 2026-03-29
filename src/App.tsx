import React, { useState, useEffect } from 'react';
import { 
  Pizza, Clock, MapPin, Phone, Instagram, Facebook, 
  Bike, CalendarDays, Users, Star, Flame, 
  Award, QrCode, TabletSmartphone, ChevronRight, CheckCircle2, LogIn, LogOut
} from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { db, auth } from './firebase';

// --- Types ---
type Section = 'home' | 'cardapio' | 'sobre' | 'delivery' | 'reservas' | 'contato';

interface MenuItem {
  id: string;
  name: string;
  ingredients: string;
  basePrice: number;
  image: string;
  isWeekendOnly?: boolean;
}

// --- Data ---
const MENU_ITEMS: MenuItem[] = [
  {
    id: '1',
    name: 'Margherita DOP',
    ingredients: 'Molho de tomate San Marzano, mozzarella di bufala fresca, manjericão e azeite extra virgem.',
    basePrice: 65,
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '2',
    name: 'Diavola Premium',
    ingredients: 'Molho de tomate, fior di latte, salame picante italiano, mel trufado e pimenta calabresa.',
    basePrice: 78,
    image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '3',
    name: 'Burrata & Parma',
    ingredients: 'Fior di latte, presunto parma envelhecido 24 meses, burrata fresca inteira e rúcula.',
    basePrice: 92,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '4',
    name: 'Truffle Mushroom',
    ingredients: 'Creme de ricota, mix de cogumelos frescos, azeite de trufas brancas e parmesão ralado.',
    basePrice: 85,
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=800',
    isWeekendOnly: true
  },
  {
    id: '5',
    name: 'Quattro Formaggi',
    ingredients: 'Gorgonzola dolce, provolone defumado, fior di latte e parmesão grana padano.',
    basePrice: 80,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '6',
    name: 'Pistacchio & Mortadella',
    ingredients: 'Pesto de pistache, mortadela italiana com pistache, stracciatella e raspas de limão siciliano.',
    basePrice: 88,
    image: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&q=80&w=800'
  }
];

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleOrderClick = () => {
    if (!user) {
      handleLogin();
    } else {
      setActiveSection('delivery');
    }
  };
  
  // Reservation Form State
  const [resName, setResName] = useState('');
  const [resDate, setResDate] = useState('');
  const [resTime, setResTime] = useState('');
  const [resGuests, setResGuests] = useState('2');
  const [resStatus, setResStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Dynamic Pricing Logic
  const getDynamicPriceAndAvailability = (item: MenuItem) => {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const hour = now.getHours();

    let currentPrice = item.basePrice;
    let isAvailable = true;
    let tagMessage = '';

    // Terça Tavares (Tuesday Discount: 15% off)
    if (day === 2) {
      currentPrice = currentPrice * 0.85;
      tagMessage = 'Terça Tavares -15%';
    }

    // Weekend Only Items
    if (item.isWeekendOnly && (day >= 1 && day <= 4)) {
      isAvailable = false;
      tagMessage = 'Apenas Finais de Semana';
    }

    // Happy Hour (Mon-Fri, 17h-19h)
    if (day >= 1 && day <= 5 && hour >= 17 && hour < 19) {
      currentPrice = currentPrice * 0.90;
      tagMessage = 'Happy Hour -10%';
    }

    return {
      price: currentPrice.toFixed(2).replace('.', ','),
      isAvailable,
      tagMessage
    };
  };

  const handleReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setResStatus('loading');
    try {
      await addDoc(collection(db, 'reservations'), {
        name: resName,
        date: resDate,
        time: resTime,
        guests: parseInt(resGuests),
        createdAt: new Date().toISOString(),
        status: 'pending',
        userId: user.uid
      });
      setResStatus('success');
      setResName('');
      setResDate('');
      setResTime('');
      setResGuests('2');
      setTimeout(() => setResStatus('idle'), 5000);
    } catch (error) {
      console.error('Error adding reservation: ', error);
      setResStatus('error');
    }
  };

  const navLinks: { id: Section; label: string }[] = [
    { id: 'home', label: 'Início' },
    { id: 'cardapio', label: 'Cardápio' },
    { id: 'sobre', label: 'Sobre Nós' },
    { id: 'delivery', label: 'Delivery' },
    { id: 'reservas', label: 'Reservas' },
    { id: 'contato', label: 'Contato' }
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-200 font-sans selection:bg-[#E31B23] selection:text-white">
      
      {/* HEADER */}
      <header className="fixed top-0 w-full z-50 bg-[#0A0A0A]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <div 
              className="flex items-center cursor-pointer"
              onClick={() => setActiveSection('home')}
            >
              <h1 className="text-3xl font-bold tracking-wider text-white">
                TAVARES <span className="text-[#E31B23]">|</span> <span className="font-cursive text-2xl text-[#FFD700] lowercase tracking-normal">Pizziaria</span>
              </h1>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex space-x-8">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => setActiveSection(link.id)}
                  className={`text-sm font-semibold uppercase tracking-wider transition-colors hover:text-[#E31B23] ${
                    activeSection === link.id ? 'text-[#E31B23]' : 'text-gray-300'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </nav>

            {/* CTA Button & Photo */}
            <div className="hidden md:flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3 mr-2">
                  <img src={user.photoURL || ''} alt="User" className="w-8 h-8 rounded-full border border-gray-600" />
                  <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-white flex items-center" title="Sair">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button onClick={handleLogin} className="text-sm font-bold text-white hover:text-[#FFD700] uppercase tracking-wider mr-2 flex items-center">
                  <LogIn className="w-4 h-4 mr-1" /> Entrar
                </button>
              )}
              <button 
                onClick={handleOrderClick}
                className="bg-[#E31B23] hover:bg-[#c4151c] text-white px-6 py-2 rounded-full font-bold uppercase tracking-wider transition-all transform hover:scale-105 shadow-[0_0_15px_rgba(227,27,35,0.4)]"
              >
                Pedir Agora
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-gray-300 hover:text-white">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {isMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {isMenuOpen && (
          <div className="md:hidden bg-[#141414] border-b border-white/10">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => {
                    setActiveSection(link.id);
                    setIsMenuOpen(false);
                  }}
                  className={`block w-full text-left px-3 py-2 rounded-md text-base font-medium uppercase ${
                    activeSection === link.id ? 'text-[#E31B23] bg-white/5' : 'text-gray-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <div className="mt-4 flex flex-col space-y-3 px-3">
                {user ? (
                  <div className="flex items-center justify-between bg-white/5 p-3 rounded-md">
                    <div className="flex items-center space-x-3">
                      <img src={user.photoURL || ''} alt="User" className="w-8 h-8 rounded-full border border-gray-600" />
                      <span className="text-sm text-white">{user.displayName?.split(' ')[0]}</span>
                    </div>
                    <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-white">Sair</button>
                  </div>
                ) : (
                  <button onClick={handleLogin} className="w-full bg-white/10 text-white px-4 py-2 rounded-md font-bold uppercase tracking-wider flex items-center justify-center">
                    <LogIn className="w-4 h-4 mr-2" /> Fazer Login
                  </button>
                )}
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => {
                      handleOrderClick();
                      setIsMenuOpen(false);
                    }}
                    className="w-full bg-[#E31B23] text-white px-4 py-2 rounded-md font-bold uppercase tracking-wider"
                  >
                    Pedir Agora
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="pt-20">
        
        {/* HOME SECTION */}
        <section className={`spa-section ${activeSection === 'home' ? 'active' : ''}`}>
          {/* Hero */}
          <div className="relative h-[90vh] flex items-center justify-center">
            <div className="absolute inset-0 z-0">
              <img 
                src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=2000" 
                alt="Pizza Hero" 
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/80 via-[#0A0A0A]/60 to-[#0A0A0A]"></div>
            </div>
            
            <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
              <span className="font-cursive text-[#FFD700] text-3xl md:text-5xl mb-4 block drop-shadow-lg">
                A verdadeira arte napolitana
              </span>
              <h2 className="text-6xl md:text-8xl font-bold text-white mb-6 tracking-tight drop-shadow-2xl">
                PIZZA <span className="text-[#E31B23]">TAVARES</span>
              </h2>
              <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl mx-auto font-light">
                Fermentação natural de 48 horas, ingredientes importados e o calor inconfundível do nosso forno a lenha.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button 
                  onClick={() => setActiveSection('cardapio')}
                  className="bg-[#E31B23] hover:bg-[#c4151c] text-white px-8 py-4 rounded-full font-bold uppercase tracking-widest transition-all transform hover:scale-105"
                >
                  Ver Cardápio
                </button>
                <button 
                  onClick={() => setActiveSection('reservas')}
                  className="bg-transparent border-2 border-white hover:border-[#FFD700] hover:text-[#FFD700] text-white px-8 py-4 rounded-full font-bold uppercase tracking-widest transition-all"
                >
                  Fazer Reserva
                </button>
              </div>
            </div>
          </div>

          {/* Differentials */}
          <div className="py-20 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="bg-[#141414] p-8 rounded-2xl text-center border border-white/5 hover:border-[#E31B23]/50 transition-colors group">
                  <div className="w-16 h-16 mx-auto bg-[#E31B23]/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Flame className="w-8 h-8 text-[#E31B23]" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Forno a Lenha</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">Assadas a 450°C em forno a lenha tradicional, garantindo a borda perfeitamente alveolada e crocante.</p>
                </div>
                <div className="bg-[#141414] p-8 rounded-2xl text-center border border-white/5 hover:border-[#FFD700]/50 transition-colors group">
                  <div className="w-16 h-16 mx-auto bg-[#FFD700]/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Clock className="w-8 h-8 text-[#FFD700]" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">48h Fermentação</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">Massa de longa fermentação natural (levain), resultando em uma pizza leve e de fácil digestão.</p>
                </div>
                <div className="bg-[#141414] p-8 rounded-2xl text-center border border-white/5 hover:border-[#E31B23]/50 transition-colors group">
                  <div className="w-16 h-16 mx-auto bg-[#E31B23]/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Award className="w-8 h-8 text-[#E31B23]" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Ingredientes DOP</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">Tomates San Marzano, farinha 00 italiana e azeites com Denominação de Origem Protegida.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Terça Tavares Promo */}
          <div className="py-20 bg-[#141414] border-y border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row items-center gap-12">
                <div className="lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&q=80&w=1000" 
                    alt="Terça Tavares" 
                    className="rounded-2xl shadow-2xl shadow-[#E31B23]/20"
                  />
                </div>
                <div className="lg:w-1/2">
                  <span className="text-[#FFD700] font-bold tracking-widest uppercase text-sm mb-2 block">Promoção Exclusiva</span>
                  <h2 className="text-5xl font-bold text-white mb-6">A Famosa <span className="text-[#E31B23]">Terça Tavares</span></h2>
                  <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                    Toda terça-feira, a tradição fala mais alto. Desfrute de 15% de desconto em todas as pizzas clássicas do nosso cardápio. Uma oportunidade perfeita para reunir a família no meio da semana.
                  </p>
                  <button 
                    onClick={() => setActiveSection('cardapio')}
                    className="flex items-center text-white font-bold uppercase tracking-wider hover:text-[#E31B23] transition-colors"
                  >
                    Ver Cardápio Promocional <ChevronRight className="ml-2 w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CARDÁPIO SECTION */}
        <section className={`spa-section ${activeSection === 'cardapio' ? 'active' : ''}`}>
          <div className="py-20 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <span className="font-cursive text-[#FFD700] text-3xl mb-2 block">Nossas Especialidades</span>
                <h2 className="text-5xl font-bold text-white uppercase tracking-tight">Cardápio <span className="text-[#E31B23]">Premium</span></h2>
                <p className="mt-4 text-gray-400 max-w-2xl mx-auto">
                  Preços e disponibilidade atualizados automaticamente.
                </p>
              </div>

              {/* Digital Menu Banners */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
                <div className="bg-gradient-to-r from-[#141414] to-[#1a1a1a] p-6 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">Cardápio Digital</h3>
                    <p className="text-sm text-gray-400">Acesse via QR Code na sua mesa.</p>
                  </div>
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                    <QrCode className="w-6 h-6 text-[#FFD700]" />
                  </div>
                </div>
                <div className="bg-gradient-to-r from-[#141414] to-[#1a1a1a] p-6 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">Autoatendimento</h3>
                    <p className="text-sm text-gray-400">Disponível nos tablets do salão.</p>
                  </div>
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                    <TabletSmartphone className="w-6 h-6 text-[#E31B23]" />
                  </div>
                </div>
              </div>

              {/* Menu Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {MENU_ITEMS.map((item) => {
                  const { price, isAvailable, tagMessage } = getDynamicPriceAndAvailability(item);
                  
                  return (
                    <div key={item.id} className="bg-[#141414] rounded-2xl overflow-hidden border border-white/5 group hover:border-[#E31B23]/30 transition-all">
                      <div className="relative h-64 overflow-hidden">
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${!isAvailable ? 'grayscale opacity-50' : ''}`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] to-transparent"></div>
                        
                        {/* Floating Price Tag */}
                        <div className="absolute top-4 right-4 bg-[#E31B23] text-white font-bold px-4 py-2 rounded-full shadow-lg">
                          R$ {price}
                        </div>

                        {/* Dynamic Tag */}
                        {tagMessage && (
                          <div className="absolute top-4 left-4 bg-[#FFD700] text-[#0A0A0A] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-lg">
                            {tagMessage}
                          </div>
                        )}
                      </div>
                      
                      <div className="p-6">
                        <h3 className="text-2xl font-bold text-white mb-2">{item.name}</h3>
                        <p className="text-gray-400 text-sm mb-6 min-h-[60px]">{item.ingredients}</p>
                        
                        <button 
                          disabled={!isAvailable}
                          onClick={handleOrderClick}
                          className={`w-full py-3 rounded-xl font-bold uppercase tracking-wider transition-colors ${
                            isAvailable 
                              ? 'bg-white/5 hover:bg-[#E31B23] text-white border border-white/10 hover:border-[#E31B23]' 
                              : 'bg-white/5 text-gray-600 cursor-not-allowed border border-white/5'
                          }`}
                        >
                          {isAvailable ? 'Adicionar ao Pedido' : 'Indisponível Agora'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SOBRE SECTION */}
        <section className={`spa-section ${activeSection === 'sobre' ? 'active' : ''}`}>
          <div className="py-20 bg-[#141414]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row items-center gap-16">
                {/* Image Side */}
                <div className="lg:w-1/2 relative">
                  <img 
                    src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&q=80&w=1000" 
                    alt="Chef Tavares" 
                    className="rounded-2xl shadow-2xl grayscale hover:grayscale-0 transition-all duration-700"
                  />
                  {/* Floating Seal */}
                  <div className="absolute -bottom-8 -right-8 bg-[#E31B23] w-32 h-32 rounded-full flex items-center justify-center border-4 border-[#141414] shadow-xl animate-[spin_20s_linear_infinite]">
                    <div className="text-center transform">
                      <span className="block text-white font-bold uppercase text-sm tracking-widest">Desde</span>
                      <span className="block text-[#FFD700] font-title text-3xl">1990</span>
                    </div>
                  </div>
                </div>

                {/* Text Side */}
                <div className="lg:w-1/2">
                  <span className="font-cursive text-[#FFD700] text-3xl mb-2 block">Nossa História</span>
                  <h2 className="text-5xl font-bold text-white mb-6 uppercase">Tradição de <span className="text-[#E31B23]">Família</span></h2>
                  
                  <div className="space-y-6 text-gray-300 text-lg font-light leading-relaxed mb-10">
                    <p>
                      Tudo começou em 1990, quando o patriarca da família Tavares trouxe da Itália não apenas receitas, mas a paixão pela verdadeira pizza napolitana.
                    </p>
                    <p>
                      Hoje, mantemos a tradição viva. Nossa massa descansa por 48 horas, nossos tomates vêm das encostas do Vesúvio e nosso forno a lenha nunca esfria. Não fazemos apenas pizzas, criamos memórias ao redor da mesa.
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-8 border-t border-white/10 pt-8">
                    <div>
                      <h4 className="text-4xl font-bold text-[#FFD700] mb-2">+50k</h4>
                      <p className="text-sm text-gray-400 uppercase tracking-wider font-bold">Pizzas Servidas</p>
                    </div>
                    <div>
                      <div className="flex items-center mb-2">
                        <h4 className="text-4xl font-bold text-[#FFD700] mr-2">4.9</h4>
                        <Star className="w-6 h-6 text-[#FFD700] fill-current" />
                      </div>
                      <p className="text-sm text-gray-400 uppercase tracking-wider font-bold">Avaliação Média</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DELIVERY SECTION */}
        <section className={`spa-section ${activeSection === 'delivery' ? 'active' : ''}`}>
          <div className="py-24 bg-[#0A0A0A] relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(#E31B23 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
            
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
              <div className="w-24 h-24 bg-[#E31B23]/10 rounded-full flex items-center justify-center mx-auto mb-8">
                <Bike className="w-12 h-12 text-[#E31B23]" />
              </div>
              
              <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 uppercase">Delivery <span className="text-[#E31B23]">Rápido</span></h2>
              
              <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 mb-10 shadow-2xl">
                <p className="text-xl text-gray-300 mb-6">
                  Peça no conforto da sua casa. Nossa embalagem térmica garante que sua pizza chegue perfeita, como se tivesse acabado de sair do forno.
                </p>
                <div className="flex items-center justify-center space-x-2 text-[#FFD700] font-bold text-lg bg-[#FFD700]/10 py-3 px-6 rounded-full inline-flex mx-auto">
                  <Clock className="w-5 h-5" />
                  <span>Tempo médio de entrega: 35-45 min</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-6 mb-16">
                <button 
                  onClick={() => {
                    if (!user) handleLogin();
                    else window.open('https://wa.me/5515996192740', '_blank');
                  }}
                  className="bg-[#25D366] hover:bg-[#1ebe57] text-white px-8 py-4 rounded-xl font-bold uppercase tracking-wider text-lg flex items-center justify-center transition-transform transform hover:scale-105"
                >
                  <Phone className="w-6 h-6 mr-3" /> Pedir via WhatsApp
                </button>
                <button 
                  onClick={() => {
                    if (!user) handleLogin();
                    else alert('Redirecionando para o iFood...');
                  }}
                  className="bg-[#EA1D2C] hover:bg-[#c71724] text-white px-8 py-4 rounded-xl font-bold uppercase tracking-wider text-lg flex items-center justify-center transition-transform transform hover:scale-105"
                >
                  Pedir no iFood
                </button>
              </div>

              {/* Super App Info */}
              <div className="border-t border-white/10 pt-10">
                <h3 className="text-2xl font-bold text-white mb-4">Tecnologia Tavares</h3>
                <p className="text-gray-400 max-w-2xl mx-auto">
                  Um Super App com PDV, Delivery, Mesas e Comandas, Emissão Fiscal, Gestão e Integração em um único sistema. Tudo para garantir a melhor experiência para você.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* RESERVAS SECTION */}
        <section className={`spa-section ${activeSection === 'reservas' ? 'active' : ''}`}>
          <div className="py-20 bg-[#141414]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row gap-16">
                {/* Info Side */}
                <div className="lg:w-1/2">
                  <span className="font-cursive text-[#FFD700] text-3xl mb-2 block">Experiência Única</span>
                  <h2 className="text-5xl font-bold text-white mb-8 uppercase">Reserve sua <span className="text-[#E31B23]">Mesa</span></h2>
                  
                  <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                    Garanta seu lugar em nosso salão principal e viva a experiência completa da Família Tavares. Ideal para comemorações, encontros românticos ou reuniões de negócios.
                  </p>

                  <ul className="space-y-6">
                    <li className="flex items-start">
                      <CheckCircle2 className="w-6 h-6 text-[#E31B23] mr-4 flex-shrink-0 mt-1" />
                      <div>
                        <h4 className="text-white font-bold text-lg">Ambiente Climatizado</h4>
                        <p className="text-gray-400 text-sm">Conforto em qualquer estação do ano.</p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <CheckCircle2 className="w-6 h-6 text-[#E31B23] mr-4 flex-shrink-0 mt-1" />
                      <div>
                        <h4 className="text-white font-bold text-lg">Carta de Vinhos</h4>
                        <p className="text-gray-400 text-sm">Rótulos selecionados para harmonizar com nossas pizzas.</p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <CheckCircle2 className="w-6 h-6 text-[#E31B23] mr-4 flex-shrink-0 mt-1" />
                      <div>
                        <h4 className="text-white font-bold text-lg">Espaço Kids</h4>
                        <p className="text-gray-400 text-sm">Diversão segura para os pequenos enquanto você relaxa.</p>
                      </div>
                    </li>
                  </ul>
                </div>

                {/* Form Side */}
                <div className="lg:w-1/2">
                  <div className="bg-[#0A0A0A] p-8 md:p-10 rounded-2xl border border-white/10 shadow-2xl">
                    <h3 className="text-2xl font-bold text-white mb-6 uppercase">Faça sua Reserva</h3>
                    
                    {!user ? (
                      <div className="text-center py-8">
                        <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                        <h4 className="text-xl font-bold text-white mb-2">Login Necessário</h4>
                        <p className="text-gray-400 mb-6">Para garantir sua reserva, por favor faça login com sua conta Google.</p>
                        <button 
                          onClick={handleLogin}
                          className="bg-[#E31B23] hover:bg-[#c4151c] text-white px-8 py-3 rounded-xl font-bold uppercase tracking-wider transition-colors flex items-center justify-center mx-auto"
                        >
                          <LogIn className="w-5 h-5 mr-2" /> Fazer Login
                        </button>
                      </div>
                    ) : resStatus === 'success' ? (
                      <div className="bg-green-500/10 border border-green-500 text-green-500 p-6 rounded-xl text-center">
                        <CheckCircle2 className="w-12 h-12 mx-auto mb-4" />
                        <h4 className="text-xl font-bold mb-2">Reserva Solicitada!</h4>
                        <p>Entraremos em contato em breve para confirmar sua mesa.</p>
                      </div>
                    ) : (
                      <form onSubmit={handleReservation} className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Nome Completo</label>
                          <input 
                            type="text" 
                            required
                            value={resName}
                            onChange={(e) => setResName(e.target.value)}
                            className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#E31B23] transition-colors"
                            placeholder="Seu nome"
                          />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Data</label>
                            <div className="relative">
                              <CalendarDays className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                              <input 
                                type="date" 
                                required
                                value={resDate}
                                onChange={(e) => setResDate(e.target.value)}
                                className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-[#E31B23] transition-colors [color-scheme:dark]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Horário</label>
                            <div className="relative">
                              <Clock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                              <input 
                                type="time" 
                                required
                                value={resTime}
                                onChange={(e) => setResTime(e.target.value)}
                                className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-[#E31B23] transition-colors [color-scheme:dark]"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Pessoas</label>
                          <div className="relative">
                            <Users className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                            <select 
                              value={resGuests}
                              onChange={(e) => setResGuests(e.target.value)}
                              className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-[#E31B23] transition-colors appearance-none"
                            >
                              <option value="1">1 Pessoa</option>
                              <option value="2">2 Pessoas</option>
                              <option value="3">3 Pessoas</option>
                              <option value="4">4 Pessoas</option>
                              <option value="5">5 Pessoas</option>
                              <option value="6">6+ Pessoas</option>
                            </select>
                          </div>
                        </div>

                        <button 
                          type="submit"
                          disabled={resStatus === 'loading'}
                          className="w-full bg-[#E31B23] hover:bg-[#c4151c] text-white py-4 rounded-xl font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                        >
                          {resStatus === 'loading' ? 'Enviando...' : 'Confirmar Reserva'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONTATO SECTION */}
        <section className={`spa-section ${activeSection === 'contato' ? 'active' : ''}`}>
          <div className="py-20 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-5xl font-bold text-white uppercase tracking-tight">Fale <span className="text-[#E31B23]">Conosco</span></h2>
                <p className="mt-4 text-gray-400 max-w-2xl mx-auto">
                  Estamos sempre de portas abertas para receber você.
                </p>
              </div>

              {/* Info Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                <div className="bg-[#141414] p-8 rounded-2xl border border-white/5 text-center">
                  <div className="w-14 h-14 bg-[#E31B23]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <MapPin className="w-7 h-7 text-[#E31B23]" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 uppercase">Endereço</h3>
                  <p className="text-gray-400 text-sm">Av. Pereira Ignacio, 977<br/>Jardim Maria Paulina<br/>Boituva - SP, 18557-430</p>
                </div>
                
                <div className="bg-[#141414] p-8 rounded-2xl border border-white/5 text-center">
                  <div className="w-14 h-14 bg-[#E31B23]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Phone className="w-7 h-7 text-[#E31B23]" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 uppercase">Contato</h3>
                  <p className="text-gray-400 text-sm mb-2">(15) 99619-2740</p>
                  <p className="text-gray-400 text-sm">contato@pizzariatavares.com.br</p>
                </div>

                <div className="bg-[#141414] p-8 rounded-2xl border border-white/5 text-center">
                  <div className="w-14 h-14 bg-[#E31B23]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Clock className="w-7 h-7 text-[#E31B23]" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 uppercase">Horários</h3>
                  <p className="text-gray-400 text-sm mb-2">Terça a Quinta: 18h às 23h</p>
                  <p className="text-gray-400 text-sm">Sexta a Domingo: 18h às 00h</p>
                </div>
              </div>

              {/* Map Block */}
              <div className="w-full h-[400px] bg-[#141414] rounded-2xl border border-white/10 overflow-hidden relative flex items-center justify-center group">
                {/* Simulating Google Maps integration visually for the SPA */}
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1600')] bg-cover bg-center opacity-30 grayscale group-hover:grayscale-0 transition-all duration-700"></div>
                <div className="absolute inset-0 bg-black/50"></div>
                
                <div className="relative z-10 text-center bg-[#0A0A0A]/90 p-8 rounded-xl border border-white/10 backdrop-blur-sm max-w-md mx-4">
                  <MapPin className="w-10 h-10 text-[#E31B23] mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-white mb-2">Visite-nos</h3>
                  <p className="text-gray-300 mb-6">Av. Pereira Ignacio, 977 - Boituva, SP</p>
                  <a 
                    href="https://maps.google.com/?q=Av.+Pereira+Ignacio,+977+-+Jardim+Maria+Paulina,+Boituva+-+SP,+18557-430" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-block bg-white text-black px-6 py-3 rounded-full font-bold uppercase tracking-wider hover:bg-[#E31B23] hover:text-white transition-colors"
                  >
                    Abrir no Maps
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#141414] border-t border-white/5 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-2">
              <h2 className="text-3xl font-bold tracking-wider text-white mb-6">
                TAVARES <span className="text-[#E31B23]">|</span> <span className="font-cursive text-2xl text-[#FFD700] lowercase tracking-normal">Pizziaria</span>
              </h2>
              <p className="text-gray-400 text-sm max-w-md leading-relaxed">
                A verdadeira arte napolitana em Boituva. Tradição, ingredientes premium e muito amor em cada fatia.
              </p>
            </div>
            
            <div>
              <h4 className="text-white font-bold uppercase tracking-wider mb-6">Links Rápidos</h4>
              <ul className="space-y-3">
                {navLinks.map(link => (
                  <li key={link.id}>
                    <button 
                      onClick={() => setActiveSection(link.id)}
                      className="text-gray-400 hover:text-[#E31B23] text-sm transition-colors"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold uppercase tracking-wider mb-6">Redes Sociais</h4>
              <div className="flex space-x-4">
                <a href="#" className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400 hover:bg-[#E31B23] hover:text-white transition-colors">
                  <Instagram className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400 hover:bg-[#E31B23] hover:text-white transition-colors">
                  <Facebook className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
          
          <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-500 text-xs mb-4 md:mb-0">
              &copy; {new Date().getFullYear()} Pizziaria Familia Tavares. Todos os direitos reservados.
            </p>
            <p className="text-gray-500 text-xs">
              Desenvolvido com tecnologia Super App.
            </p>
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP BUTTON */}
      <a 
        href="https://wa.me/5515996192740" 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 bg-[#25D366] text-white w-14 h-14 rounded-full flex items-center justify-center shadow-[0_4px_15px_rgba(37,211,102,0.4)] hover:scale-110 transition-transform"
        aria-label="Falar no WhatsApp"
      >
        <Phone className="w-6 h-6" />
      </a>
    </div>
  );
}
