import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot,
  addDoc,
  deleteDoc,
  getDocs,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { 
  ShoppingBag, User, ShoppingCart, X, Star, Zap, 
  Search, Heart, Package, Truck, ShieldCheck, 
  ChevronLeft, Plus, LayoutDashboard, Headphones, 
  Trash2, ArrowRight, MapPin, Smartphone, Info, 
  Home, Menu, Filter, CreditCard, Settings, Camera,
  LogOut, Mail, Phone, Map
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'jt-trading-enterprise-v50';

const CATEGORIES = ["All", "Men", "Women", "Kids", "Sports", "Premium"];

const INITIAL_PRODUCTS = [
  { name: "JT Air Max Elite", price: 4999, category: "Men", img1: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500", img2: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=500", img3: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500", desc: "Top-tier performance running shoes with air cushion technology." },
  { name: "Classic Leather Loafer", price: 2499, category: "Men", img1: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=500", img2: "", img3: "", desc: "Elegant formal leather loafers for professional meetings." },
  { name: "Street King Sneakers", price: 1899, category: "Men", img1: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=500", img2: "", img3: "", desc: "Durable street sneakers with extra grip sole." },
  { name: "JT Rosé Stilettos", price: 3499, category: "Women", img1: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500", img2: "", img3: "", desc: "Elegant pink high heels for parties." },
  { name: "Pastel Cloud Sneakers", price: 2200, category: "Women", img1: "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=500", img2: "", img3: "", desc: "Ultra-soft walking sneakers in pastel colors." },
  { name: "JT Thunder Soccer Cleats", price: 3200, category: "Sports", img1: "https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?w=500", img2: "", img3: "", desc: "High-grip studs for firm ground soccer." },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    name: "JT Customer",
    phone: "+91 00000 00000",
    address: "Ranchi, Jharkhand",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400"
  });
  const [view, setView] = useState('home');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Auth & Initial Data
  useEffect(() => {
    const init = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
      onAuthStateChanged(auth, async (u) => {
        setUser(u);
        setLoading(false);
        if (u) checkAndSeedDatabase();
      });
    };
    init();
  }, []);

  // Database Seeder
  const checkAndSeedDatabase = async () => {
    const prodCol = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const snap = await getDocs(prodCol);
    if (snap.empty) {
      notify("Stock loading...");
      for (const p of INITIAL_PRODUCTS) {
        await addDoc(prodCol, { ...p, rating: 4.5, reviews: 100, createdAt: serverTimestamp() });
      }
    }
  };

  // Profile Data Sync
  useEffect(() => {
    if (!user) return;
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'info');
    const unsubProfile = onSnapshot(profileRef, (d) => {
      if (d.exists()) setProfile(d.data());
    });
    return () => unsubProfile();
  }, [user]);

  // General Sync Listeners
  useEffect(() => {
    if (!user) return;
    const unsubProd = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'products'), (s) => {
      setProducts(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubCart = onSnapshot(doc(db, 'artifacts', appId, 'users', user.uid, 'cart', 'main'), (d) => {
      if (d.exists()) setCart(d.data().items || []);
    });
    const unsubOrders = onSnapshot(collection(db, 'artifacts', appId, 'users', user.uid, 'orders'), (s) => {
      setOrders(s.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => { unsubProd(); unsubCart(); unsubOrders(); };
  }, [user]);

  const notify = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.target);
    const updatedProfile = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      address: formData.get('address'),
      avatar: formData.get('avatar'),
      email: user.email || 'guest@jt-trading.com'
    };
    await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'info'), updatedProfile);
    setIsEditingProfile(false);
    notify("Profile Updated!");
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => (activeCategory === "All" || p.category === activeCategory) && p.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [products, activeCategory, searchQuery]);

  if (loading) return (
    <div className="h-screen w-full flex items-center justify-center bg-white animate-pulse">
      <div className="text-xl font-black tracking-tighter italic">JT <span className="text-blue-600 not-italic">PRO</span></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-32 font-sans">
      
      {/* --- Admin Toggle --- */}
      <button 
        onClick={() => setShowAdminPanel(true)}
        className="fixed top-4 right-4 z-[60] bg-white/80 backdrop-blur p-3 rounded-2xl shadow-xl border border-slate-100 text-slate-400"
      >
        <Settings className="w-5 h-5" />
      </button>

      {/* --- Toast --- */}
      {notification && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white px-8 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
          <Zap className="w-4 h-4 text-blue-400 fill-blue-400" />
          <span className="text-[10px] font-black uppercase tracking-widest">{notification}</span>
        </div>
      )}

      {/* --- Views --- */}
      {view === 'home' && (
        <div className="animate-in fade-in duration-500">
          <header className="p-6 bg-white rounded-b-[40px] shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div onClick={() => setView('me')} className="flex items-center gap-3 active:scale-95 transition-all">
                <img src={profile.avatar} className="w-10 h-10 rounded-full border-2 border-blue-100" />
                <div>
                   <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Welcome,</p>
                   <h2 className="text-sm font-black text-slate-900 truncate max-w-[120px]">{profile.name}</h2>
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl relative" onClick={() => setView('cart')}>
                <ShoppingCart className="w-5 h-5 text-slate-400" />
                {cart.length > 0 && <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-white">{cart.length}</span>}
              </div>
            </div>
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
              <input 
                type="text" 
                placeholder="Find shoes for you..." 
                className="w-full bg-slate-50 py-4 pl-12 pr-4 rounded-2xl outline-none font-bold text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setActiveCategory(c)} className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all shrink-0 ${activeCategory === c ? 'bg-slate-900 border-slate-900 text-white shadow-xl' : 'bg-white border-slate-100 text-slate-400'}`}>
                  {c}
                </button>
              ))}
            </div>
          </header>

          <div className="p-6 grid grid-cols-2 gap-4">
            {filteredProducts.map(p => (
              <div key={p.id} onClick={() => { setSelectedProduct(p); setView('detail'); }} className="bg-white p-3 rounded-[32px] border border-slate-100 active:scale-95 transition-all">
                <div className="aspect-square rounded-[24px] overflow-hidden bg-slate-50 mb-3 relative">
                  <img src={p.img1} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[8px] font-black text-blue-600">₹{p.price}</span>
                </div>
                <h3 className="text-xs font-black text-slate-800 line-clamp-1">{p.name}</h3>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'detail' && selectedProduct && (
        <div className="animate-in slide-in-from-right duration-300 bg-white min-h-screen">
          <div className="relative aspect-[4/5] bg-slate-100">
             <button onClick={() => setView('home')} className="absolute top-6 left-6 z-10 p-3 bg-white/80 backdrop-blur rounded-2xl shadow-lg"><ChevronLeft className="w-6 h-6"/></button>
             <img src={selectedProduct.img1} className="w-full h-full object-cover" />
          </div>
          <div className="p-8 -translate-y-8 bg-white rounded-t-[40px] shadow-2xl">
             <h2 className="text-3xl font-black mb-1">{selectedProduct.name}</h2>
             <p className="text-blue-600 font-black text-2xl mb-6">₹{selectedProduct.price}</p>
             <p className="text-sm text-slate-500 font-medium leading-relaxed mb-10">{selectedProduct.desc}</p>
             <button onClick={() => {
                const newCart = [...cart, { ...selectedProduct, qty: 1 }];
                setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'cart', 'main'), { items: newCart });
                notify("Added to bag!");
             }} className="w-full bg-slate-900 text-white py-6 rounded-[28px] font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-slate-200 active:scale-95">Add to Bag</button>
          </div>
        </div>
      )}

      {view === 'cart' && (
        <div className="p-8 animate-in slide-in-from-bottom">
           <h2 className="text-4xl font-black tracking-tighter mb-8">My <span className="text-blue-600">Bag</span></h2>
           {cart.length === 0 ? (
             <p className="text-slate-300 font-black uppercase text-xs text-center py-20">Bag is empty</p>
           ) : (
             <div className="space-y-4">
                {cart.map((item, idx) => (
                   <div key={idx} className="bg-white p-4 rounded-[32px] border border-slate-100 flex items-center gap-6 shadow-sm">
                      <img src={item.img1} className="w-20 h-20 rounded-2xl object-cover" />
                      <div className="flex-1">
                         <h4 className="text-sm font-black">{item.name}</h4>
                         <p className="text-blue-600 font-black text-sm">₹{item.price}</p>
                      </div>
                      <button onClick={async () => {
                         const nc = cart.filter((_, i) => i !== idx);
                         await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'cart', 'main'), { items: nc });
                      }} className="p-3 text-rose-500"><Trash2 className="w-5 h-5"/></button>
                   </div>
                ))}
                <div className="bg-slate-900 p-8 rounded-[48px] text-white mt-10">
                   <div className="flex justify-between items-baseline mb-8">
                      <span className="text-xs font-black uppercase opacity-50 tracking-widest">Grand Total</span>
                      <span className="text-3xl font-black">₹{cart.reduce((s,i)=>s+i.price, 0)}</span>
                   </div>
                   <button onClick={async () => {
                      const order = { items: cart, date: new Date().toISOString(), total: cart.reduce((s,i)=>s+i.price, 0), status: 'Shipped' };
                      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'orders'), order);
                      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'cart', 'main'), { items: [] });
                      setView('orders');
                      notify("Order Placed!");
                   }} className="w-full bg-blue-600 py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl">Complete Order</button>
                </div>
             </div>
           )}
        </div>
      )}

      {view === 'orders' && (
        <div className="p-8 animate-in fade-in">
           <h2 className="text-4xl font-black tracking-tighter mb-8">Order <span className="text-blue-600">History</span></h2>
           <div className="space-y-4">
              {orders.map((o, idx) => (
                <div key={idx} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
                   <div className="flex justify-between items-center mb-4">
                      <span className="text-[10px] font-black uppercase text-slate-400">Date: {new Date(o.date).toLocaleDateString()}</span>
                      <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase">{o.status}</span>
                   </div>
                   <div className="flex gap-2 overflow-x-auto mb-4">
                      {o.items.map((it, i) => <img key={i} src={it.img1} className="w-12 h-12 rounded-xl object-cover border border-slate-50"/>)}
                   </div>
                   <p className="text-xl font-black">₹{o.total}</p>
                </div>
              ))}
           </div>
        </div>
      )}

      {/* --- Profile View --- */}
      {view === 'me' && (
        <div className="p-8 animate-in slide-in-from-right duration-500">
           <h2 className="text-4xl font-black tracking-tighter mb-8">My <span className="text-blue-600">Profile</span></h2>
           
           {/* Profile Header */}
           <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-xl mb-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -translate-y-12 translate-x-12" />
              <div className="relative z-10 flex flex-col items-center">
                 <div className="relative mb-4 group">
                    <img src={profile.avatar} className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-2xl" />
                    <button onClick={() => setIsEditingProfile(true)} className="absolute bottom-0 right-0 bg-slate-900 text-white p-2.5 rounded-full shadow-xl">
                       <Camera className="w-4 h-4" />
                    </button>
                 </div>
                 <h3 className="text-2xl font-black text-slate-900">{profile.name}</h3>
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Premium Member</p>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-slate-50">
                 <div className="text-center">
                    <p className="text-xl font-black text-blue-600">{orders.length}</p>
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Total Orders</p>
                 </div>
                 <div className="text-center border-l border-slate-50">
                    <p className="text-xl font-black text-blue-600">{cart.length}</p>
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">In Bag</p>
                 </div>
              </div>
           </div>

           {/* Contact & Address */}
           <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center gap-4">
                 <div className="bg-slate-50 p-3 rounded-2xl"><Phone className="w-5 h-5 text-slate-400" /></div>
                 <div>
                    <p className="text-[9px] font-black uppercase text-slate-300 tracking-widest">Phone Number</p>
                    <p className="text-sm font-black text-slate-800">{profile.phone}</p>
                 </div>
              </div>
              <div className="flex items-center gap-4">
                 <div className="bg-slate-50 p-3 rounded-2xl"><MapPin className="w-5 h-5 text-slate-400" /></div>
                 <div>
                    <p className="text-[9px] font-black uppercase text-slate-300 tracking-widest">Primary Address</p>
                    <p className="text-sm font-black text-slate-800 line-clamp-1">{profile.address}</p>
                 </div>
              </div>
              <button onClick={() => setIsEditingProfile(true)} className="w-full bg-slate-50 text-slate-900 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest border border-slate-100 active:scale-95 transition-all">Edit All Details</button>
           </div>

           <button onClick={() => setView('orders')} className="w-full mt-6 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center justify-between font-black text-sm text-slate-700">
              <span className="flex items-center gap-3"><Package className="w-5 h-5 text-blue-600" /> Track Orders</span>
              <ArrowRight className="w-4 h-4 text-slate-300" />
           </button>
           
           <button className="w-full mt-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center justify-between font-black text-sm text-rose-500">
              <span className="flex items-center gap-3"><LogOut className="w-5 h-5" /> Sign Out</span>
           </button>
        </div>
      )}

      {/* --- Profile Edit Modal --- */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-xl flex items-end">
           <div className="bg-white w-full rounded-t-[48px] p-8 animate-in slide-in-from-bottom duration-500 pb-12">
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-2xl font-black">Edit <span className="text-blue-600">Info</span></h2>
                 <button onClick={() => setIsEditingProfile(false)} className="p-2 bg-slate-50 rounded-xl"><X className="w-6 h-6"/></button>
              </div>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                 <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 mb-2 block tracking-widest">Full Name</label>
                    <input name="name" defaultValue={profile.name} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" required />
                 </div>
                 <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 mb-2 block tracking-widest">Avatar URL</label>
                    <input name="avatar" defaultValue={profile.avatar} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm text-blue-600" required />
                 </div>
                 <div className="flex gap-4">
                    <div className="flex-1">
                       <label className="text-[10px] font-black uppercase text-slate-400 ml-4 mb-2 block tracking-widest">Mobile</label>
                       <input name="phone" defaultValue={profile.phone} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" required />
                    </div>
                 </div>
                 <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 mb-2 block tracking-widest">Shipping Address</label>
                    <textarea name="address" defaultValue={profile.address} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm h-24" required />
                 </div>
                 <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-slate-200 mt-4">Save Profile</button>
              </form>
           </div>
        </div>
      )}

      {/* --- Admin Control Panel --- */}
      {showAdminPanel && (
        <div className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6">
           <div className="bg-white w-full max-w-lg rounded-[48px] p-8 max-h-[90vh] overflow-y-auto no-scrollbar relative">
              <button onClick={() => setShowAdminPanel(false)} className="absolute top-6 right-6 p-2 bg-slate-50 rounded-xl"><X className="w-6 h-6"/></button>
              <h2 className="text-2xl font-black mb-8 flex items-center gap-3 text-blue-600"><LayoutDashboard/> Admin Mode</h2>
              
              <form onSubmit={async (e) => {
                 e.preventDefault();
                 const f = e.target;
                 const p = {
                    name: f.pname.value,
                    price: Number(f.pprice.value),
                    category: f.pcat.value,
                    img1: f.pimg.value,
                    desc: f.pdesc.value,
                    rating: 4.5,
                    createdAt: serverTimestamp()
                 };
                 await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'products'), p);
                 f.reset();
                 notify("Added Successfully!");
              }} className="space-y-4">
                 <input name="pname" placeholder="Shoe Name" className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" required />
                 <input name="pprice" type="number" placeholder="Price" className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" required />
                 <select name="pcat" className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm">
                    {CATEGORIES.filter(c=>c!=='All').map(c=><option key={c} value={c}>{c}</option>)}
                 </select>
                 <input name="pimg" placeholder="Image URL" className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" required />
                 <textarea name="pdesc" placeholder="Details..." className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-medium text-sm h-20" required />
                 <button type="submit" className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg">Push Live</button>
              </form>

              <div className="mt-10 pt-10 border-t border-slate-50">
                 <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">Inventory List</p>
                 <div className="space-y-2">
                    {products.slice(0, 5).map(p => (
                       <div key={p.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl">
                          <span className="text-[10px] font-black truncate max-w-[150px]">{p.name}</span>
                          <button onClick={() => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', p.id))} className="text-rose-500"><Trash2 className="w-4 h-4"/></button>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* --- Bottom Nav --- */}
      <nav className="fixed bottom-0 inset-x-0 z-[50] bg-white/95 backdrop-blur-xl border-t border-slate-100 px-8 py-5 flex justify-between items-center rounded-t-[40px] shadow-2xl safe-bottom">
        {[
          { icon: Home, label: 'Home', v: 'home' },
          { icon: ShoppingBag, label: 'Bag', v: 'cart' },
          { icon: Package, label: 'Orders', v: 'orders' },
          { icon: User, label: 'Profile', v: 'me' }
        ].map(item => (
          <button 
            key={item.label} 
            onClick={() => setView(item.v)}
            className={`flex flex-col items-center gap-1.5 transition-all ${view === item.v ? 'text-blue-600 -translate-y-2' : 'text-slate-300'}`}
          >
            <item.icon className="w-6 h-6" strokeWidth={view === item.v ? 3 : 2} />
            <span className="text-[8px] font-black uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>

    </div>
  );
}
