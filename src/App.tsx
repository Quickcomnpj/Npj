import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Bike, MapPin, Search, ShoppingCart, Store, Clock3, PackageCheck, LogOut, Heart, Eye, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import { LocationPicker } from "./LocationPicker";
import type { DeliveryAddress } from "./LocationPicker";

type Product = { id: string | number; name: string; price: number; unit: string; category: string; emoji: string; imageUrl?: string | null; shop: string; shopId: string | null; shopDelivery: boolean; catalogProductId?: string | null; stockQuantity?: number; shopStatus?: string; shopLatitude?: number | null; shopLongitude?: number | null; shopRadiusKm?: number };
type SellerProduct = { id: string; name: string; price: number; unit: string; stock_quantity: number; is_available: boolean; image_url: string | null; category_id: string | null; catalog_product_id?: string | null; catalog_products?: { image_url: string | null } | null; categories?: { name: string } | null };
type MasterProduct = { id: string; name: string; unit: string; image_url: string | null; category_id: string | null; categories?: { name: string } | null };
type AdminShop = { id: string; name: string; phone: string; address: string; area: string; description?: string | null; status: string; created_at: string; owner_id: string; owner_full_name?: string | null; owner_phone?: string | null };
type SellerVerificationDocument = { id: string; shop_id: string; owner_id: string; document_type: "owner_identity" | "business_registration" | "pan_vat"; file_path: string; original_filename: string; mime_type: string; file_size: number; status: "pending" | "approved" | "rejected"; review_note: string | null; created_at: string };
type RiderProfile = { id: string; full_name: string | null; phone: string | null; role: string };
type RiderVerificationDocument = { id:string; rider_id:string; document_type:"owner_identity"|"driving_licence"|"vehicle_registration"; file_path:string; original_filename:string; mime_type:string; file_size:number; status:"pending"|"approved"|"rejected"; review_note:string|null; created_at:string };
type DeliveryAdminOrder = { id: string; order_number: number; status: string; delivery_mode: string; total: number; shops?: { name: string } | null; customer_addresses?: { recipient_name: string; phone: string; address_line: string; area: string; landmark?: string | null } | null; delivery_assignments?: { rider_id: string | null; picked_up_at: string | null; delivered_at: string | null }[] };
type Order = { id: string; order_number: number; status: string; delivery_mode: string; payment_method?: string; payment_status?: string; subtotal?: number; delivery_fee?: number; total: number; created_at: string; order_items?: { product_name_snapshot: string; quantity: number }[]; shops?: { name: string } | null; delivery_assignments?: { id: string; rider_id: string | null; rider?: { full_name: string | null; phone: string | null } | null }[]; customer_addresses?: { recipient_name: string; phone: string; address_line: string; area: string; landmark?: string | null } | null };
const asRelationArray = <T,>(value: T | T[] | null | undefined): T[] =>
  Array.isArray(value) ? value : value == null ? [] : [value];

const demoProducts: Product[] = [
  {id:1,name:"Fresh tomatoes",price:35,unit:"500 g",category:"Vegetables",emoji:"🍅",shop:"New Nepal Fresh Mart",shopId:null,shopDelivery:false},
  {id:2,name:"Whole milk",price:90,unit:"1 litre",category:"Dairy",emoji:"🥛",shop:"City Dairy & More",shopId:null,shopDelivery:false},
  {id:3,name:"Basmati rice",price:145,unit:"1 kg",category:"Groceries",emoji:"🍚",shop:"Sharma General Store",shopId:null,shopDelivery:false},
  {id:4,name:"Bananas",price:60,unit:"6 pcs",category:"Fruits",emoji:"🍌",shop:"New Nepal Fresh Mart",shopId:null,shopDelivery:false},
  {id:5,name:"Potato chips",price:30,unit:"1 pack",category:"Snacks",emoji:"🍟",shop:"Sharma General Store",shopId:null,shopDelivery:false},
  {id:6,name:"Dish wash liquid",price:110,unit:"500 ml",category:"Home care",emoji:"🧴",shop:"City Mart",shopId:null,shopDelivery:false},
  {id:7,name:"Red apples",price:220,unit:"1 kg",category:"Fruits",emoji:"🍎",shop:"New Nepal Fresh Mart",shopId:null,shopDelivery:false},
  {id:8,name:"Brown bread",price:75,unit:"400 g",category:"Bakery",emoji:"🍞",shop:"City Dairy & More",shopId:null,shopDelivery:false}
];
const categories = ["All","Groceries","Vegetables","Fruits","Dairy","Snacks","Bakery","Home care","Personal Care","Beverages","Baby Care","Meat & Seafood","Spices & Masala","Stationery","Pet Supplies","Frozen Foods","Other"];
const categoryEmojis: Record<string,string> = { "Groceries":"🌾","Vegetables":"🥬","Fruits":"🍎","Dairy":"🥛","Snacks":"🍿","Bakery":"🍞","Home care":"🧹","Personal Care":"🧴","Beverages":"🥤","Baby Care":"🍼","Meat & Seafood":"🍗","Spices & Masala":"🌶️","Stationery":"📚","Pet Supplies":"🐾","Frozen Foods":"🧊","Other":"🛍️" };
const categoryUnits: Record<string,string[]> = {
  "Groceries":["1 kg","500 g","250 g","5 kg","10 kg","1 piece","1 pack","1 bag","1 packet","1 dozen"],
  "Vegetables":["1 kg","500 g","250 g","1 piece","1 bunch","1 dozen","1 crate"],
  "Fruits":["1 kg","500 g","250 g","1 piece","1 dozen","1 box","1 dozen"],
  "Dairy":["1 litre","500 ml","250 ml","200 ml","1 kg","500 g","1 piece","1 pack","1 dozen"],
  "Snacks":["1 pack","1 packet","1 piece","1 box","1 dozen","100 g","200 g","500 g"],
  "Bakery":["1 piece","1 loaf","1 pack","1 box","250 g","400 g","500 g","1 kg"],
  "Home care":["1 piece","1 bottle","250 ml","500 ml","1 litre","1 kg","500 g","1 pack","1 packet"],
  "Personal Care":["1 piece","1 bottle","100 ml","200 ml","500 ml","1 pack","1 tube","1 bar"],
  "Beverages":["200 ml","250 ml","300 ml","500 ml","1 litre","1.5 litre","2 litre","1 bottle","1 can","1 pack"],
  "Baby Care":["1 piece","1 pack","1 packet","1 bottle","100 ml","200 ml","1 kg","1 diaper pack"],
  "Meat & Seafood":["1 kg","500 g","250 g","1 piece","1 pack"],
  "Spices & Masala":["1 kg","500 g","250 g","100 g","50 g","1 packet","1 pack","1 jar"],
  "Stationery":["1 piece","1 pack","1 packet","1 dozen","1 box","1 set"],
  "Pet Supplies":["1 kg","500 g","1 pack","1 packet","1 piece","1 bottle"],
  "Frozen Foods":["1 kg","500 g","250 g","1 pack","1 packet","1 piece","1 box"],
  "Other":["1 piece","1 pack","1 kg","500 g","1 litre","500 ml","1 box"]
};
const unitsFor = (category:string,current:string) => Array.from(new Set([...(categoryUnits[category] || categoryUnits.Other), ...(current ? [current] : [])]));
const money = (value: number) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const statusLabel = (value: string) => value.replaceAll("_"," ");
const customerOrderSteps = ["placed","accepted","preparing","ready_for_pickup","picked_up","delivered"];

function DeliveryMap({latitude,longitude,destination,label}:{latitude:number;longitude:number;destination?:string;label:string}) {
  const delta = 0.012;
  const bbox = [longitude-delta,latitude-delta,longitude+delta,latitude+delta].join("%2C");
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude}%2C${longitude}`;
  const directionsUrl = destination ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}` : "";
  return <div className="delivery-map-card" style={{marginTop:12,border:"1px solid #dce3e8",borderRadius:12,overflow:"hidden"}}>
    <div style={{padding:"10px 12px",fontWeight:700,fontSize:13}}>📍 {label}</div>
    <iframe className="delivery-map-frame" title={label} src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade"/>
    <div style={{padding:10,display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}>
      <small>Updated GPS position · OpenStreetMap</small>
      {directionsUrl && <a href={directionsUrl} target="_blank" rel="noreferrer" className="outline-action" style={{textDecoration:"none"}}>Navigate to destination ↗</a>}
    </div>
  </div>;
}

export default function App() {
  const [category,setCategory] = useState("All");
  const [search,setSearch] = useState("");
  const [sortBy,setSortBy] = useState("recommended");
  const [priceFilter,setPriceFilter] = useState("all");
  const [shopFilter,setShopFilter] = useState("all");
  const [wishlist,setWishlist] = useState<string[]>(() => { try { const saved = JSON.parse(window.localStorage.getItem("click2have:wishlist:v1") || "[]"); return Array.isArray(saved) ? saved.filter((id:any)=>typeof id === "string") : []; } catch { return []; } });
  const [showWishlist,setShowWishlist] = useState(false);
  const [recentlyViewed,setRecentlyViewed] = useState<string[]>(() => { try { const saved = JSON.parse(window.localStorage.getItem("click2have:recently-viewed:v1") || "[]"); return Array.isArray(saved) ? saved.filter((id:any)=>typeof id === "string").slice(0,8) : []; } catch { return []; } });
  const [selectedProduct,setSelectedProduct] = useState<Product|null>(null);
  const [cart,setCart] = useState<Record<string,number>>({});
  const [liveProducts,setLiveProducts] = useState<Product[] | null>(null);
  const [catalogMessage,setCatalogMessage] = useState("Demo catalogue · real inventory appears when approved shops add products");
  const [authOpen,setAuthOpen] = useState(false);
  const [authMode,setAuthMode] = useState<"signin"|"signup">("signin");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [fullName,setFullName] = useState("");
  const [authMessage,setAuthMessage] = useState("");
  const [authMethod,setAuthMethod] = useState<"email"|"phone">("email");
  const [phoneNumber,setPhoneNumber] = useState("");
  const [phoneOtp,setPhoneOtp] = useState("");
  const [phoneOtpSent,setPhoneOtpSent] = useState(false);
  const [phoneOtpPurpose,setPhoneOtpPurpose] = useState<"signin"|"link">("signin");
  const [phoneBusy,setPhoneBusy] = useState(false);
  const [userPhone,setUserPhone] = useState<string|null>(null);
  const [userEmail,setUserEmail] = useState<string|null>(null);
  const [userId,setUserId] = useState<string|null>(null);
  const [profileFullName,setProfileFullName] = useState("");
  const [profilePhone,setProfilePhone] = useState("");
  const [profileMessage,setProfileMessage] = useState("");
  const [profileSaving,setProfileSaving] = useState(false);
  const [accountView,setAccountView] = useState<"home"|"profile"|"orders"|"addresses"|"wallet"|"gifts"|"support"|"privacy">("home");
  const [headerAccountOpen,setHeaderAccountOpen] = useState(false);
  const [showAccountPage,setShowAccountPage] = useState(false);
  const [shop,setShop] = useState<any>(null);
  const [shopName,setShopName] = useState("");
  const [shopPhone,setShopPhone] = useState("");
  const [sellerFullName,setSellerFullName] = useState("");
  const [sellerPhone,setSellerPhone] = useState("");
  const [shopAddress,setShopAddress] = useState("");
  const [shopDescription,setShopDescription] = useState("");
  const [shopMessage,setShopMessage] = useState("");
  const [shopLatitudeDraft,setShopLatitudeDraft] = useState("");
  const [shopLongitudeDraft,setShopLongitudeDraft] = useState("");
  const [shopRadiusDraft,setShopRadiusDraft] = useState("5");
  const [shopLocationMessage,setShopLocationMessage] = useState("");
  const [productName,setProductName] = useState("");
  const [productPrice,setProductPrice] = useState("0");
  const [productUnit,setProductUnit] = useState("1 piece");
  const [productStock,setProductStock] = useState("0");
  const [productCategory,setProductCategory] = useState("Groceries");
  const [productImageUrl,setProductImageUrl] = useState("");
  const [masterProducts,setMasterProducts] = useState<MasterProduct[]>([]);
  const [selectedCatalogProductId,setSelectedCatalogProductId] = useState("");
  const [masterProductName,setMasterProductName] = useState("");
  const [masterProductUnit,setMasterProductUnit] = useState("1 piece");
  const [masterProductCategory,setMasterProductCategory] = useState("Groceries");
  const [masterProductImage,setMasterProductImage] = useState("");
  const [masterProductDescription,setMasterProductDescription] = useState("");
  const [catalogImportMessage,setCatalogImportMessage] = useState("");
  const [masterCatalogSearch,setMasterCatalogSearch] = useState("");
  const [masterCatalogCategory,setMasterCatalogCategory] = useState("All");
  const [editingMasterImageId,setEditingMasterImageId] = useState<string|null>(null);
  const [masterImageDraft,setMasterImageDraft] = useState("");
  const [sellerCatalogSearch,setSellerCatalogSearch] = useState("");
  const [sellerProducts,setSellerProducts] = useState<SellerProduct[]>([]);
  const [editingProductId,setEditingProductId] = useState<string|null>(null);
  const [editProductName,setEditProductName] = useState("");
  const [editProductPrice,setEditProductPrice] = useState("");
  const [editProductUnit,setEditProductUnit] = useState("");
  const [editProductStock,setEditProductStock] = useState("0");
  const [editProductCategory,setEditProductCategory] = useState("Other");
  const [editProductImageUrl,setEditProductImageUrl] = useState("");
  const [editCatalogProductId,setEditCatalogProductId] = useState("");
  const [productMessage,setProductMessage] = useState("");
  const [checkoutOpen,setCheckoutOpen] = useState(false);
  const [locationOpen,setLocationOpen] = useState(false);
  const [selectedDeliveryAddress,setSelectedDeliveryAddress] = useState<DeliveryAddress | null>(null);
  const [recipientName,setRecipientName] = useState("");
  const [deliveryPhone,setDeliveryPhone] = useState("");
  const [addressLine,setAddressLine] = useState("");
  const [area,setArea] = useState("Nepalgunj");
  const [landmark,setLandmark] = useState("");
  const [deliveryMode,setDeliveryMode] = useState("platform_rider");
  const [checkoutPaymentMethod,setCheckoutPaymentMethod] = useState<"cash_on_delivery"|"wallet">("cash_on_delivery");
  const [checkoutMessage,setCheckoutMessage] = useState("");
  const [placingOrder,setPlacingOrder] = useState(false);
  const [customerOrders,setCustomerOrders] = useState<Order[]>([]);
  const [walletBalance,setWalletBalance] = useState(0);
  const [walletTransactions,setWalletTransactions] = useState<any[]>([]);
  const [walletAmount,setWalletAmount] = useState("100");
  const [walletProvider,setWalletProvider] = useState<"esewa"|"khalti">("esewa");
  const [walletMessage,setWalletMessage] = useState("");
  const [walletBusy,setWalletBusy] = useState(false);
  const [sellerOrders,setSellerOrders] = useState<Order[]>([]);
  const [sellerDeliveryFeeDrafts,setSellerDeliveryFeeDrafts] = useState<Record<string,string>>({});
  const [sellerOrderSearch,setSellerOrderSearch] = useState("");
  const [orderMessage,setOrderMessage] = useState("");
  const [appRole,setAppRole] = useState("customer");
  const [availableRoles,setAvailableRoles] = useState<string[]>(["customer"]);
  const [adminShops,setAdminShops] = useState<AdminShop[]>([]);
  const [verificationDocs,setVerificationDocs] = useState<SellerVerificationDocument[]>([]);
  const [sellerVerificationDocs,setSellerVerificationDocs] = useState<SellerVerificationDocument[]>([]);
  const [verificationMessage,setVerificationMessage] = useState("");
  const [uploadingDocument,setUploadingDocument] = useState<string|null>(null);
  const [adminMessage,setAdminMessage] = useState("");
  const [adminLoading,setAdminLoading] = useState(false);
  const [riderProfiles,setRiderProfiles] = useState<RiderProfile[]>([]);
  const [riderVerificationDocs,setRiderVerificationDocs] = useState<RiderVerificationDocument[]>([]);
  const [myRiderVerificationDocs,setMyRiderVerificationDocs] = useState<RiderVerificationDocument[]>([]);
  const [riderVerificationMessage,setRiderVerificationMessage] = useState("");
  const [deliveryAdminOrders,setDeliveryAdminOrders] = useState<DeliveryAdminOrder[]>([]);
  const [adminOrders,setAdminOrders] = useState<Order[]>([]);
  const [adminOrderSearch,setAdminOrderSearch] = useState("");
  const [adminOrderStatus,setAdminOrderStatus] = useState("all");
  const [riderAssignments,setRiderAssignments] = useState<any[]>([]);
  const [riderDeliveryRequests,setRiderDeliveryRequests] = useState<any[]>([]);
  const [riderPayoutRows,setRiderPayoutRows] = useState<any[]>([]);
  const [riderMessage,setRiderMessage] = useState("");
  const [riderGps,setRiderGps] = useState<{latitude:number;longitude:number;accuracy:number;updatedAt:string}|null>(null);
  const [customerLiveLocations,setCustomerLiveLocations] = useState<Record<string,{latitude:number;longitude:number;updated_at:string}>>({});
  const [adminLiveLocations,setAdminLiveLocations] = useState<any[]>([]);
  const [installPrompt,setInstallPrompt] = useState<any>(null);
  const [isInstalled,setIsInstalled] = useState(false);

  useEffect(() => {
    window.localStorage.setItem("click2have:wishlist:v1",JSON.stringify(wishlist));
  },[wishlist]);

  useEffect(() => {
    if (!checkoutOpen) return;
    document.getElementById("checkout-panel")?.scrollIntoView({behavior:"smooth",block:"start"});
  },[checkoutOpen]);

  useEffect(() => {
    window.localStorage.setItem("click2have:recently-viewed:v1",JSON.stringify(recentlyViewed));
  },[recentlyViewed]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event:Event) => {
      event.preventDefault();
      setInstallPrompt(event as any);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    if (window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone) setIsInstalled(true);
    window.addEventListener("beforeinstallprompt",handleBeforeInstallPrompt);
    window.addEventListener("appinstalled",handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt",handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled",handleAppInstalled);
    };
  },[]);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === "accepted") setInstallPrompt(null);
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => {
      setUserEmail(data.session?.user.email ?? data.session?.user.phone ?? null);
      setUserPhone(data.session?.user.phone ?? null);
      setUserId(data.session?.user.id ?? null);
      setRecipientName(String(data.session?.user.user_metadata?.full_name ?? ""));
    });
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,session) => {
      setUserEmail(session?.user.email ?? session?.user.phone ?? null);
      setUserPhone(session?.user.phone ?? null);
      setUserId(session?.user.id ?? null);
      if (session?.user.user_metadata?.full_name) setRecipientName(String(session.user.user_metadata.full_name));
    });
    return () => subscription.unsubscribe();
  },[]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!supabase || !userId) { setProfileFullName(""); setProfilePhone(""); return; }
      const {data,error} = await supabase.from("profiles").select("full_name,phone").eq("id",userId).maybeSingle();
      if (!active) return;
      if (error) { setProfileMessage("Could not load profile: " + error.message); return; }
      setProfileFullName(data?.full_name || "");
      setProfilePhone(data?.phone || "");
    }
    void loadProfile();
    return () => { active = false; };
  },[userId]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      if (!supabase) { setLiveProducts(null); return; }
      const {data,error} = await supabase.from("products").select("id,name,price,unit,image_url,catalog_product_id,stock_quantity,catalog_products(image_url),shop_id,shops(name,accepts_shop_delivery,status,latitude,longitude,service_radius_km),categories(name)").eq("is_available",true).eq("shops.status","approved").gt("stock_quantity",0).order("name");
      if (!active) return;
      if (error) { setCatalogMessage("Could not load live inventory. Please try again later."); return; }
      const mapped: Product[] = (data || []).map((p:any) => ({
        id:p.id,name:p.name,price:Number(p.price),unit:p.unit || "piece",category:p.categories?.name || "Other",
        emoji:"🛍️",imageUrl:p.image_url || p.catalog_products?.image_url || null,shop:p.shops?.name || "Local shop",shopId:p.shop_id,shopDelivery:Boolean(p.shops?.accepts_shop_delivery),catalogProductId:p.catalog_product_id || null,stockQuantity:Number(p.stock_quantity || 0),shopStatus:p.shops?.status || "unknown",shopLatitude:p.shops?.latitude == null ? null : Number(p.shops.latitude),shopLongitude:p.shops?.longitude == null ? null : Number(p.shops.longitude),shopRadiusKm:Number(p.shops?.service_radius_km || 5)
      }));
      setLiveProducts(mapped);
      setCatalogMessage(mapped.length ? "Live stock from approved Nepalgunj shops · order directly from the seller" : "No approved shop inventory yet. Local shops can onboard and add products.");
    }
    void loadProducts();
    return () => { active = false; };
  },[]);

  useEffect(() => {
    let active = true;
    async function loadRole() {
      if (!supabase || !userId) { setAppRole("customer"); setAdminShops([]); return; }
      const [{data,error},{data:roleRows, error:rolesError}] = await Promise.all([
        supabase.from("profiles").select("role").eq("id",userId).maybeSingle(),
        supabase.from("user_app_roles").select("role").eq("user_id",userId)
      ]);
      if (!active) return;
      // Never downgrade a valid account to Customer because an unrelated shop query fails.
      if (error || rolesError) {
        setAdminMessage("Account access lookup failed: " + (error?.message || rolesError?.message));
        return;
      }
      const baseRole = data?.role || "customer";
      const roles = Array.from(new Set([baseRole, ...(roleRows || []).map((item:any)=>item.role)]));
      // Only infer Seller access from shop ownership for accounts without an explicit Admin/Rider role.
      let shopLookupWarning = "";
      if (!roles.includes("admin") && !roles.includes("rider") && baseRole === "customer") {
        const {data:ownedShops,error:ownedShopsError} = await supabase.from("shops").select("id").eq("owner_id",userId).limit(1);
        if (!active) return;
        if (ownedShopsError) shopLookupWarning = " Seller lookup unavailable: " + ownedShopsError.message;
        else if ((ownedShops || []).length > 0) roles.splice(0, roles.length, "seller");
      }
      const role = roles.includes("admin") ? "admin" : roles.includes("rider") ? "rider" : roles.includes("seller") ? "seller" : "customer";
      setAvailableRoles(roles);
      setAppRole(role);
      setAdminMessage("Available access: " + roles.join(", ") + ". Active: " + role + "." + shopLookupWarning);
      if (role === "admin") {
        const {data:shops,error:shopsError} = await supabase.from("shops").select("id,name,phone,address,area,description,status,created_at,owner_id").order("created_at",{ascending:false}).limit(100);
        if (!active) return;
        if (shopsError) setAdminMessage("Admin access active. Shop list could not load: " + shopsError.message);
        else setAdminShops(await attachSellerContactDetails(shops || []));
      } else setAdminShops([]);
    }
    void loadRole();
    return () => { active = false; };
  },[userId]);

  async function refreshRiderAdminData() {
    if (!supabase || appRole !== "admin") return;
    const [{data:profiles,error:profilesError},{data:orders,error:ordersError},{data:payouts,error:payoutsError},{data:riderDocs,error:riderDocsError},{data:locations,error:locationsError},{data:allOrders,error:allOrdersError}] = await Promise.all([
      supabase.from("profiles").select("id,full_name,phone,role").order("created_at",{ascending:false}).limit(100),
      supabase.from("orders").select("id,order_number,status,delivery_mode,total,shops(name),customer_addresses(recipient_name,phone,address_line,area,landmark),delivery_assignments(rider_id,picked_up_at,delivered_at)").eq("delivery_mode","platform_rider").eq("status","ready_for_pickup").order("created_at",{ascending:false}).limit(100),
      supabase.from("delivery_assignments").select("id,rider_id,commission_amount,commission_paid_at,delivered_at,orders(order_number,total,status)").not("delivered_at","is",null).gt("commission_amount",0).order("delivered_at",{ascending:false}).limit(100),
      supabase.from("rider_verification_documents").select("id,rider_id,document_type,file_path,original_filename,mime_type,file_size,status,review_note,created_at").order("created_at",{ascending:false}).limit(300),
      supabase.from("rider_live_locations").select("assignment_id,order_id,rider_id,latitude,longitude,accuracy_m,updated_at,orders(order_number,status,shops(name),customer_addresses(address_line,area))").in("orders.status",["ready_for_pickup","picked_up"]).order("updated_at",{ascending:false}).limit(100),
      supabase.from("orders").select("id,order_number,status,delivery_mode,payment_method,payment_status,subtotal,delivery_fee,total,created_at,shops(name),customer_addresses(recipient_name,phone,address_line,area,landmark),delivery_assignments(id,rider_id,rider:profiles(full_name,phone)),order_items(product_name_snapshot,quantity)").order("created_at",{ascending:false}).limit(200)
    ]);
    if (profilesError) setAdminMessage("Rider roster: " + profilesError.message);
    else setRiderProfiles((profiles || []) as RiderProfile[]);
    if (riderDocsError) setAdminMessage("Rider verification documents: " + riderDocsError.message);
    else setRiderVerificationDocs((riderDocs || []) as RiderVerificationDocument[]);
    if (locationsError) setAdminMessage("Live rider locations: " + locationsError.message);
    else setAdminLiveLocations(locations || []);
    if (ordersError) setAdminMessage("Delivery orders: " + ordersError.message);
    else setDeliveryAdminOrders((orders || []).map((order:any)=>({...order,delivery_assignments:asRelationArray(order.delivery_assignments)})) as unknown as DeliveryAdminOrder[]);
    if (allOrdersError) setAdminMessage("All orders: " + allOrdersError.message);
    else setAdminOrders((allOrders || []).map((order:any)=>({...order,delivery_assignments:asRelationArray(order.delivery_assignments),order_items:asRelationArray(order.order_items)})) as unknown as Order[]);
    if (payoutsError) setRiderMessage("Commission records: " + payoutsError.message);
    else setRiderPayoutRows(payouts || []);
  }

  useEffect(() => {
    if (appRole === "admin") void refreshRiderAdminData();
  },[appRole]);

  useEffect(() => {
    if (!supabase || appRole !== "admin") return;
    const client = supabase;
    const channel = client.channel("admin-live-rider-locations")
      .on("postgres_changes",{event:"*",schema:"public",table:"rider_live_locations"},()=>{void refreshRiderAdminData();})
      .on("postgres_changes",{event:"*",schema:"public",table:"orders"},()=>{void refreshRiderAdminData();})
      .subscribe();
    return () => { void client.removeChannel(channel); };
  },[appRole]);
  async function changeProfileRole(profileId:string,role:"customer"|"rider") {
    if (!supabase || appRole !== "admin") return;
    setRiderMessage("Updating account role…");
    const {error} = await supabase.from("profiles").update({role}).eq("id",profileId);
    if (error) { setRiderMessage(error.message); return; }
    setRiderProfiles(current=>current.map(profile=>profile.id===profileId?{...profile,role}:profile));
    setRiderMessage("Account role updated.");
  }

  async function sendDeliveryRequests(orderId:string) {
    if (!supabase || appRole !== "admin") return;
    const requiredRiderDocs = ["owner_identity","driving_licence","vehicle_registration"];
    const eligibleRiders = riderProfiles.filter(profile=>profile.role==="rider" && requiredRiderDocs.every(type=>riderVerificationDocs.some(doc=>doc.rider_id===profile.id && doc.document_type===type && doc.status==="approved")));
    if (!eligibleRiders.length) { setRiderMessage("No fully verified riders are available. Riders must have all three documents approved first."); return; }
    setRiderMessage("Sending delivery request to available riders…");
    const {data:existing,error:lookupError} = await supabase.from("delivery_assignments").select("id").eq("order_id",orderId).maybeSingle();
    if (lookupError) { setRiderMessage(lookupError.message); return; }
    if (existing) { setRiderMessage("This order already has an assigned rider."); return; }
    const rows = eligibleRiders.map(rider=>({order_id:orderId,rider_id:rider.id,status:"pending"}));
    const {error} = await supabase.from("delivery_requests").upsert(rows,{onConflict:"order_id,rider_id",ignoreDuplicates:true});
    if (error) { setRiderMessage(error.message); return; }
    setRiderMessage("Delivery request sent to " + eligibleRiders.length + " rider(s). The first rider to accept gets the order.");
    await refreshRiderAdminData();
  }

  async function markRiderCommissionPaid(assignmentId:string) {
    if (!supabase || appRole !== "admin") return;
    setRiderMessage("Recording rider payout…");
    const {error} = await supabase.from("delivery_assignments").update({commission_paid_at:new Date().toISOString()}).eq("id",assignmentId).is("commission_paid_at",null);
    if (error) { setRiderMessage(error.message); return; }
    setRiderMessage("Rider commission marked as paid.");
    await refreshRiderAdminData();
  }

  async function refreshMyRiderVerificationDocuments() {
    if (!supabase || !userId || appRole!=="rider") return;
    const {data,error}=await supabase.from("rider_verification_documents").select("id,rider_id,document_type,file_path,original_filename,mime_type,file_size,status,review_note,created_at").eq("rider_id",userId).order("created_at",{ascending:false});
    if (error) { setRiderVerificationMessage(error.message); return; }
    setMyRiderVerificationDocs((data || []) as RiderVerificationDocument[]);
  }
  async function uploadRiderDocument(documentType:RiderVerificationDocument["document_type"],file:File) {
    if (!supabase || !userId || appRole!=="rider") return;
    if (!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)) { setRiderVerificationMessage("Use a PDF, JPG, PNG or WEBP file."); return; }
    if (file.size>10*1024*1024) { setRiderVerificationMessage("Each document must be 10 MB or smaller."); return; }
    setUploadingDocument(documentType); setRiderVerificationMessage("Uploading document securely…");
    const extension=file.name.split(".").pop()?.toLowerCase() || "file";
    const path=`${userId}/${documentType}-${crypto.randomUUID()}.${extension}`;
    const {error:uploadError}=await supabase.storage.from("rider-verification").upload(path,file,{contentType:file.type,upsert:false});
    if (uploadError) { setRiderVerificationMessage(uploadError.message); setUploadingDocument(null); return; }
    const existing=myRiderVerificationDocs.find(doc=>doc.document_type===documentType);
    const payload={rider_id:userId,document_type:documentType,file_path:path,original_filename:file.name,mime_type:file.type,file_size:file.size,status:"pending",review_note:null,reviewed_by:null,reviewed_at:null};
    const result=existing?.status==="rejected" ? await supabase.from("rider_verification_documents").update(payload).eq("id",existing.id) : await supabase.from("rider_verification_documents").insert(payload);
    if (result.error) { await supabase.storage.from("rider-verification").remove([path]); setRiderVerificationMessage(result.error.message); setUploadingDocument(null); return; }
    setRiderVerificationMessage("Document uploaded. It is waiting for admin review."); setUploadingDocument(null); await refreshMyRiderVerificationDocuments();
  }
  async function openRiderVerificationDocument(path:string) {
    if (!supabase || appRole!=="admin") return;
    const {data,error}=await supabase.storage.from("rider-verification").createSignedUrl(path,300);
    if (error || !data?.signedUrl) { setAdminMessage(error?.message || "Could not open rider document."); return; }
    window.open(data.signedUrl,"_blank","noopener,noreferrer");
  }
  async function reviewRiderDocument(doc:RiderVerificationDocument,status:"approved"|"rejected") {
    if (!supabase || appRole!=="admin") return;
    const {error}=await supabase.from("rider_verification_documents").update({status,reviewed_by:userId,reviewed_at:new Date().toISOString(),review_note:status==="approved"?"Document verified by admin.":"Please upload a corrected document."}).eq("id",doc.id);
    if (error) { setAdminMessage(error.message); return; }
    setAdminMessage("Rider document marked "+status+"."); await refreshRiderAdminData();
  }

  async function refreshRiderAssignments() {
    if (!supabase || !userId || appRole !== "rider") return;
    const [{data,error},{data:requests, error:requestsError}] = await Promise.all([
      supabase.from("delivery_assignments").select("id,order_id,rider_id,picked_up_at,delivered_at,commission_amount,commission_paid_at,orders(id,order_number,status,delivery_mode,payment_method,total,payment_status,created_at,shops(name,address,area,latitude,longitude),customer_addresses(recipient_name,phone,address_line,area,landmark,latitude,longitude))").eq("rider_id",userId).order("picked_up_at",{ascending:true}),
      supabase.from("delivery_requests").select("id,order_id,status,created_at,orders(id,order_number,status,total,shops(name),customer_addresses(recipient_name,phone,address_line,area,landmark))").eq("rider_id",userId).eq("status","pending").order("created_at",{ascending:false})
    ]);
    if (error) { setRiderMessage(error.message); return; }
    if (requestsError) { setRiderMessage(requestsError.message); return; }
    setRiderAssignments(data || []);
    setRiderDeliveryRequests(requests || []);
  }

  async function respondToDeliveryRequest(requestId:string,accept:boolean) {
    if (!supabase || !userId || appRole!=="rider") return;
    setRiderMessage(accept ? "Accepting delivery request…" : "Declining delivery request…");
    const result = accept
      ? await supabase.rpc("accept_delivery_request",{p_request_id:requestId})
      : await supabase.from("delivery_requests").update({status:"declined",responded_at:new Date().toISOString()}).eq("id",requestId).eq("rider_id",userId).eq("status","pending");
    if (result.error) { setRiderMessage(result.error.message); await refreshRiderAssignments(); return; }
    setRiderMessage(accept ? "Delivery accepted! This order is now assigned to you." : "Delivery request declined.");
    await refreshRiderAssignments();
  }

  useEffect(() => {
    if (appRole === "rider") { void refreshRiderAssignments(); void refreshMyRiderVerificationDocuments(); }
  },[userId,appRole]);

  async function updateRiderDelivery(assignment:any,action:"pickup"|"deliver") {
    if (!supabase || !userId) return;
    const order = assignment.orders;
    if (!order) return;
    setRiderMessage(action==="pickup"?"Confirming rider pickup…":order.payment_status==="paid"?"Recording delivery…":"Recording delivery and cash collection…");
    const {error} = await supabase.rpc("rider_complete_delivery_step",{
      p_assignment_id:assignment.id,
      p_action:action
    });
    if (error) { setRiderMessage(error.message); return; }
    setRiderMessage(action==="pickup"?"Pickup confirmed. Deliver the order to the customer.":order.payment_status==="paid"?"Delivery confirmed. Online payment was already received.":"Delivery confirmed and COD payment recorded as paid.");
    await refreshRiderAssignments();
  }

  async function attachSellerContactDetails(rows:any[]):Promise<AdminShop[]> {
    if (!supabase || !rows.length) return rows as AdminShop[];
    const ownerIds=Array.from(new Set(rows.map(row=>row.owner_id).filter(Boolean)));
    const {data,error}=await supabase.from("profiles").select("id,full_name,phone").in("id",ownerIds);
    if (error) { setAdminMessage("Shop list loaded, but seller contact details could not be loaded: "+error.message); return rows as AdminShop[]; }
    const profiles=new Map((data||[]).map((profile:any)=>[profile.id,profile]));
    return rows.map(row=>({...row,owner_full_name:profiles.get(row.owner_id)?.full_name || null,owner_phone:profiles.get(row.owner_id)?.phone || null})) as AdminShop[];
  }

  async function refreshAdminShops() {
    if (!supabase || appRole !== "admin") return;
    setAdminLoading(true);
    const {data,error} = await supabase.from("shops").select("id,name,phone,address,area,description,status,created_at,owner_id").order("created_at",{ascending:false}).limit(100);
    setAdminLoading(false);
    if (error) { setAdminMessage(error.message); return; }
    setAdminShops(await attachSellerContactDetails(data || []));
    setAdminMessage("Shop list refreshed.");
  }

  async function moderateShop(shopId:string,status:"approved"|"rejected"|"suspended") {
    if (!supabase || appRole !== "admin") return;
    if (status === "approved") {
      const required = ["owner_identity","business_registration","pan_vat"];
      const approved = verificationDocs.filter(doc=>doc.shop_id===shopId && doc.status==="approved").map(doc=>doc.document_type);
      if (!required.every(type=>approved.includes(type as any))) { setAdminMessage("Cannot approve yet: approve all three seller documents first."); return; }
    }
    setAdminMessage("Updating shop status…");
    const {error} = await supabase.from("shops").update({status}).eq("id",shopId);
    if (error) { setAdminMessage(error.message); return; }
    setAdminShops(current => current.map(item => item.id === shopId ? {...item,status} : item));
    setAdminMessage("Shop status updated.");
  }

  useEffect(() => {
    let active = true;
    async function loadShop() {
      if (!supabase || !userId) { setShop(null); return; }
      const [{data:shopData},{data:profileData}] = await Promise.all([
        supabase.from("shops").select("id,name,status,phone,address,description,accepts_shop_delivery,latitude,longitude,service_radius_km").eq("owner_id",userId).maybeSingle(),
        supabase.from("profiles").select("full_name,phone").eq("id",userId).maybeSingle()
      ]);
      if (active) {
        setShop(shopData);
        if (profileData) { setSellerFullName(profileData.full_name || ""); setSellerPhone(profileData.phone || ""); }
        else setSellerFullName(String((await supabase.auth.getUser()).data.user?.user_metadata?.full_name || ""));
        if (shopData) { setShopName(shopData.name || ""); setShopPhone(shopData.phone || ""); setShopAddress(shopData.address || ""); setShopDescription(shopData.description || ""); setShopLatitudeDraft(shopData.latitude == null ? "" : String(shopData.latitude)); setShopLongitudeDraft(shopData.longitude == null ? "" : String(shopData.longitude)); setShopRadiusDraft(String(shopData.service_radius_km ?? 5)); }
      }
    }
    void loadShop();
    return () => { active = false; };
  },[userId]);

  // Shop ownership is considered during role loading so Admin/Rider accounts
  // that own legacy test shops do not gain Seller dashboard access.

  async function refreshOrders() {
    if (!supabase || !userId) return;
    const {data,error} = await supabase.from("orders").select("id,order_number,status,delivery_mode,payment_method,payment_status,subtotal,delivery_fee,total,created_at,shops(name,address,area,latitude,longitude),customer_addresses(address_line,area,latitude,longitude),order_items(product_name_snapshot,quantity),delivery_assignments(id,rider_id,rider:profiles!delivery_assignments_rider_id_fkey(full_name,phone))").eq("customer_id",userId).order("created_at",{ascending:false}).limit(20);
    if (!error) setCustomerOrders((data || []).map((order:any)=>({...order,delivery_assignments:asRelationArray(order.delivery_assignments)})) as unknown as Order[]);
    if (shop?.id) {
      const {data:sellerData,error:sellerError} = await supabase.from("orders").select("id,order_number,status,delivery_mode,payment_method,payment_status,subtotal,delivery_fee,total,created_at,order_items(product_name_snapshot,quantity),customer_addresses(recipient_name,phone,address_line,area,landmark)").eq("shop_id",shop.id).order("created_at",{ascending:false}).limit(50);
      if (!sellerError) setSellerOrders((sellerData || []) as unknown as Order[]);
      else setOrderMessage(sellerError.message);
    }
  }

  async function saveProfile(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !userId) return;
    if (!profileFullName.trim()) { setProfileMessage("Please enter your full name."); return; }
    setProfileSaving(true); setProfileMessage("Saving profile…");
    const {error} = await supabase.from("profiles").update({full_name:profileFullName.trim()}).eq("id",userId);
    setProfileSaving(false);
    if (error) { setProfileMessage("Could not save profile: " + error.message); return; }
    setRecipientName(profileFullName.trim());
    setProfileMessage("Profile updated successfully.");
  }

  async function refreshWallet() {
    if (!supabase || !userId) return;
    const [{data:balanceData,error:balanceError},{data:transactions,error:transactionsError}] = await Promise.all([
      supabase.rpc("get_my_wallet"),
      supabase.from("wallet_transactions").select("id,transaction_type,direction,amount,balance_after,description,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(15)
    ]);
    if (balanceError) { setWalletMessage("Could not load wallet balance: " + balanceError.message); return; }
    const balanceRow = Array.isArray(balanceData) ? balanceData[0] : balanceData;
    setWalletBalance(Number(balanceRow?.balance || 0));
    if (!transactionsError) setWalletTransactions(transactions || []);
  }

  async function addWalletMoney(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !userId) { setWalletMessage("Sign in to use your wallet."); return; }
    const amount = Number(walletAmount);
    if (!Number.isFinite(amount) || amount < 10 || amount > 100000) { setWalletMessage("Enter an amount between Rs. 10 and Rs. 1,00,000."); return; }
    setWalletBusy(true);
    setWalletMessage("Starting secure payment…");
    const {data,error} = await supabase.functions.invoke("wallet-payments",{
      body:{action:"initiate",provider:walletProvider,amount}
    });
    setWalletBusy(false);
    if (error || data?.error) { setWalletMessage(data?.error || error?.message || "Could not start payment."); return; }
    if (data?.provider==="esewa" && data?.paymentUrl && data?.fields) {
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.paymentUrl;
      Object.entries(data.fields as Record<string,string>).forEach(([name,value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
      return;
    }
    if (data?.paymentUrl) { window.location.assign(data.paymentUrl); return; }
    setWalletMessage("Payment provider did not return a checkout link.");
  }

  useEffect(() => {
    if (!supabase || !userId || appRole!=="customer") return;
    void refreshWallet();
  },[userId,appRole]);

  useEffect(() => {
    if (!supabase || !userId || appRole!=="customer") return;
    const params = new URLSearchParams(window.location.search);
    const callback = params.get("wallet_payment");
    if (!callback) return;
    if (callback==="failed") {
      setWalletMessage("Payment was cancelled or not completed. Your wallet has not been credited.");
      window.history.replaceState({}, "", window.location.pathname + window.location.hash);
      return;
    }
    if (callback!=="esewa" && callback!=="khalti") return;
    const reference = callback==="esewa" ? params.get("reference") || "" : "";
    const pidx = callback==="khalti" ? params.get("pidx") || "" : "";
    setWalletMessage("Verifying your payment securely…");
    void supabase.functions.invoke("wallet-payments",{
      body:{action:"verify",provider:callback,reference,pidx}
    }).then(async ({data:result,error}) => {
      if (error || result?.error) {
        setWalletMessage(result?.error || error?.message || "Payment verification is pending. Refresh your wallet shortly.");
      } else if (result?.status==="paid") {
        setWalletMessage("Payment verified. Your wallet has been credited.");
        await refreshWallet();
      } else {
        setWalletMessage(result?.message || "Payment verification is still pending.");
      }
      window.history.replaceState({}, "", window.location.pathname + window.location.hash);
    });
  },[userId,appRole]);

  useEffect(() => { void refreshOrders(); },[userId,shop?.id]);

  useEffect(() => {
    if (!supabase || appRole !== "rider" || !userId) { setRiderGps(null); return; }
    const client = supabase;
    const active = riderAssignments.filter(a=>!a.delivered_at && a.orders?.status!=="delivered" && ["ready_for_pickup","picked_up"].includes(a.orders?.status));
    if (!active.length) { setRiderGps(null); return; }
    if (!navigator.geolocation) { setRiderMessage("This device does not support GPS location."); return; }
    let lastSentAt = 0;
    const watchId = navigator.geolocation.watchPosition(async position => {
      const point = {latitude:position.coords.latitude,longitude:position.coords.longitude,accuracy:position.coords.accuracy,updatedAt:new Date().toISOString()};
      setRiderGps(point);
      if (Date.now() - lastSentAt < 10000) return;
      lastSentAt = Date.now();
      for (const assignment of active) {
        const {error} = await client.from("rider_live_locations").upsert({
          assignment_id:assignment.id,order_id:assignment.order_id,rider_id:userId,
          latitude:point.latitude,longitude:point.longitude,accuracy_m:point.accuracy,updated_at:point.updatedAt
        },{onConflict:"assignment_id"});
        if (error) setRiderMessage("GPS is available, but live location could not be shared: "+error.message);
      }
    },error=>setRiderMessage("Allow location access in your browser to share live delivery location. "+error.message),{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
    return () => navigator.geolocation.clearWatch(watchId);
  },[appRole,userId,riderAssignments]);

  useEffect(() => {
    if (!supabase || appRole !== "customer") return;
    const client = supabase;
    const activeAssignments = customerOrders.flatMap(order =>
      order.status==="ready_for_pickup" || order.status==="picked_up"
        ? (order.delivery_assignments || []).filter(a=>a.rider_id).map(a=>({id:a.id,orderId:order.id}))
        : []
    );
    if (!activeAssignments.length) return;
    let alive = true;
    const channels = activeAssignments.map(assignment => {
      const channel = client.channel("rider-location-"+assignment.id)
        .on("postgres_changes",{event:"*",schema:"public",table:"rider_live_locations",filter:"assignment_id=eq."+assignment.id},payload=>{
          if (!alive) return;
          const row:any = payload.new;
          if (row?.latitude!=null && row?.longitude!=null) setCustomerLiveLocations(current=>({...current,[assignment.id]:row}));
        }).subscribe();
      void client.from("rider_live_locations").select("assignment_id,latitude,longitude,updated_at").eq("assignment_id",assignment.id).maybeSingle()
        .then(({data})=>{if(alive && data)setCustomerLiveLocations(current=>({...current,[assignment.id]:data}));});
      return channel;
    });
    return () => { alive=false; channels.forEach(channel=>{void client.removeChannel(channel);}); };
  },[appRole,customerOrders]);

  async function submitAuth(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setAuthMessage("Sign-in is temporarily unavailable."); return; }
    setAuthMessage("Please wait…");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}})
      : await supabase.auth.signInWithPassword({email,password});
    if (result.error) { setAuthMessage(result.error.message); return; }
    if (authMode === "signup" && !result.data.session) { setAuthMessage("Check your email to confirm your account, then sign in."); return; }
    if (authMode === "signin" && result.data.user) {
      setUserId(result.data.user.id);
      setUserEmail(result.data.user.email ?? result.data.user.phone ?? email);
      const [{data:profile,error:profileError},{data:roleRows,error:rolesError}] = await Promise.all([
        supabase.from("profiles").select("role").eq("id",result.data.user.id).maybeSingle(),
        supabase.from("user_app_roles").select("role").eq("user_id",result.data.user.id)
      ]);
      if (profileError || rolesError) {
        // Keep the current dashboard state; never silently downgrade a signed-in account.
        setAdminMessage("Account access lookup failed: " + (profileError?.message || rolesError?.message));
      } else {
        const roles = Array.from(new Set([profile?.role || "customer", ...(roleRows || []).map((item:any)=>item.role)]));
        const resolvedRole = roles.includes("admin") ? "admin" : roles.includes("rider") ? "rider" : roles.includes("seller") ? "seller" : "customer";
        setAvailableRoles(roles);
        setAppRole(resolvedRole);
        setAdminMessage("Available access: " + roles.join(", ") + ". Active: " + resolvedRole + ".");
      }
    }
    setAuthMessage("Signed in successfully.");
    setAuthOpen(false);
    setPassword("");
  }

  function normaliseNepalPhone(value:string) {
    const digits = value.replace(/\D/g,"");
    if (digits.startsWith("977")) return "+" + digits;
    if (digits.length === 10) return "+977" + digits;
    return "+" + digits;
  }

  async function sendPhoneOtp() {
    if (!supabase) { setAuthMessage("Sign-in is temporarily unavailable."); return; }
    const phone = normaliseNepalPhone(phoneNumber);
    if (!/^\+977(?:96|97|98)\d{8}$/.test(phone)) { setAuthMessage("Enter a valid 10-digit Nepal mobile number starting with 96, 97 or 98."); return; }
    setPhoneBusy(true);
    setAuthMessage("Sending verification code…");
    const result = userId
      ? await supabase.auth.updateUser({phone})
      : await supabase.auth.signInWithOtp({phone,options:{data:{full_name:fullName.trim()}}});
    setPhoneBusy(false);
    if (result.error) { setAuthMessage(result.error.message); return; }
    setPhoneNumber(phone);
    setPhoneOtpPurpose(userId ? "link" : "signin");
    setPhoneOtpSent(true);
    setAuthMessage(userId ? "Code sent. Enter it to link this number to your existing account." : "Verification code sent. Enter the 6-digit code below.");
  }

  async function verifyPhoneOtp(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    const phone = normaliseNepalPhone(phoneNumber);
    if (!/^\d{6}$/.test(phoneOtp.trim())) { setAuthMessage("Enter the 6-digit verification code."); return; }
    setPhoneBusy(true);
    setAuthMessage("Verifying code…");
    const result = await supabase.auth.verifyOtp({phone,token:phoneOtp.trim(),type:phoneOtpPurpose === "link" ? "phone_change" : "sms"});
    setPhoneBusy(false);
    if (result.error) { setAuthMessage(result.error.message); return; }
    if (phoneOtpPurpose === "link" && result.data.user) {
      const {error} = await supabase.from("profiles").update({phone}).eq("id",result.data.user.id);
      setAuthMessage(error ? "Number verified, but profile contact could not be updated: " + error.message : "Mobile number verified and linked to your existing account.");
      await supabase.auth.refreshSession();
      setUserPhone(phone);
    } else {
      setAuthMessage("Mobile number verified. You are signed in.");
      setAuthOpen(false);
      setUserId(result.data.user?.id ?? null);
      setUserEmail(result.data.user?.email ?? result.data.user?.phone ?? phone);
      setUserPhone(result.data.user?.phone ?? phone);
      setRecipientName(String(result.data.user?.user_metadata?.full_name ?? ""));
    }
    setPhoneOtp("");
    setPhoneOtpSent(false);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setUserEmail(null); setUserPhone(null); setUserId(null); setShop(null); setCustomerOrders([]); setSellerOrders([]);
  }

  async function saveSellerProfile(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !userId) return;
    setShopMessage("Saving seller contact details…");
    const {error}=await supabase.from("profiles").update({full_name:sellerFullName.trim(),phone:sellerPhone.trim()}).eq("id",userId);
    if (error) { setShopMessage("Could not save seller details: "+error.message); return; }
    setShopMessage("Seller name and mobile number saved.");
  }

  async function createShop(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !userId) return;
    setShopMessage("Saving seller details and submitting shop…");
    const {error:profileError}=await supabase.from("profiles").update({full_name:sellerFullName.trim(),phone:sellerPhone.trim()}).eq("id",userId);
    if (profileError) { setShopMessage("Could not save seller details: "+profileError.message); return; }
    const {data,error} = await supabase.from("shops").insert({owner_id:userId,name:shopName,phone:shopPhone,address:shopAddress,description:shopDescription,area:"Nepalgunj"}).select("id,name,status,phone,address,description,accepts_shop_delivery").single();
    if (error) { setShopMessage(error.message); return; }
    setShop(data); setAvailableRoles(current => current.includes("seller") ? current : [...current, "seller"]); setAppRole("seller"); setShopMessage("Application submitted. Your shop is pending admin approval.");
  }

  function captureShopGps() {
    if (!navigator.geolocation) { setShopLocationMessage("This device does not support GPS location."); return; }
    setShopLocationMessage("Getting shop GPS location… Please stand at your shop.");
    navigator.geolocation.getCurrentPosition(position => {
      setShopLatitudeDraft(String(position.coords.latitude));
      setShopLongitudeDraft(String(position.coords.longitude));
      setShopLocationMessage("Shop GPS captured. Check the pin while you are physically at the shop, then save.");
    },error => setShopLocationMessage("Could not get shop GPS: " + error.message),{enableHighAccuracy:true,maximumAge:0,timeout:20000});
  }

  async function saveShopDeliverySettings() {
    if (!supabase || !shop?.id) return;
    const latitude=Number(shopLatitudeDraft), longitude=Number(shopLongitudeDraft), radius=Number(shopRadiusDraft);
    if (!shopLatitudeDraft || !shopLongitudeDraft || !Number.isFinite(latitude) || !Number.isFinite(longitude)) { setShopLocationMessage("Capture the shop GPS location first."); return; }
    if (!Number.isFinite(radius) || radius<0.5 || radius>25) { setShopLocationMessage("Choose a delivery radius between 0.5 km and 25 km."); return; }
    setShopLocationMessage("Saving shop delivery coverage…");
    const {data,error}=await supabase.rpc("update_my_shop_delivery_settings",{p_latitude:latitude,p_longitude:longitude,p_service_radius_km:radius});
    if (error) { setShopLocationMessage(error.message); return; }
    const saved=Array.isArray(data)?data[0]:data;
    if (saved) setShop((current:any)=>current?{...current,latitude:saved.latitude,longitude:saved.longitude,service_radius_km:saved.service_radius_km}:current);
    setShopLocationMessage("Shop location saved. Delivery orders will be checked against this shop’s " + radius.toFixed(1) + " km radius.");
  }

  async function refreshMasterProducts() {
    if (!supabase) return;
    const query = supabase.from("catalog_products").select("id,name,unit,image_url,category_id,categories(name),active").order("name");
    const {data,error} = appRole === "admin" ? await query : await query.eq("active",true);
    if (error) { setProductMessage(error.message); return; }
    setMasterProducts((data || []) as unknown as MasterProduct[]);
  }

  useEffect(() => { if (appRole === "admin" || appRole === "seller") void refreshMasterProducts(); },[appRole]);

  async function addMasterProduct(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || appRole !== "admin") return;
    const {data:cat,error:categoryError} = await supabase.from("categories").select("id").eq("name",masterProductCategory).maybeSingle();
    if (categoryError) { setAdminMessage(categoryError.message); return; }
    const {error} = await supabase.from("catalog_products").insert({name:masterProductName.trim(),unit:masterProductUnit.trim(),category_id:cat?.id ?? null,image_url:masterProductImage.trim() || null,description:masterProductDescription.trim() || null});
    if (error) { setAdminMessage(error.message); return; }
    setMasterProductName(""); setMasterProductUnit("1 piece"); setMasterProductImage(""); setMasterProductDescription("");
    setAdminMessage("Master catalogue product added.");
    await refreshMasterProducts();
  }

  async function importMasterCatalog(e:any) {
    const file = e.target.files?.[0] as File | undefined;
    if (!file || !supabase || appRole !== "admin") return;
    setCatalogImportMessage("Reading catalogue CSV…");
    try {
      const raw = await file.text();
      const rows:string[][] = [];
      let row:string[] = [], cell = "", quoted = false;
      for (let i=0;i<raw.length;i++) {
        const ch = raw[i];
        if (ch === '"' && quoted && raw[i+1] === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = !quoted;
        else if (ch === "," && !quoted) { row.push(cell.trim()); cell = ""; }
        else if ((ch === "\n" || ch === "\r") && !quoted) {
          if (ch === "\r" && raw[i+1] === "\n") i++;
          row.push(cell.trim()); cell = "";
          if (row.some(value=>value)) rows.push(row);
          row = [];
        } else cell += ch;
      }
      if (cell.length || row.length) { row.push(cell.trim()); if (row.some(value=>value)) rows.push(row); }
      if (rows.length < 2) { setCatalogImportMessage("CSV is empty. Add a header row and at least one product."); return; }
      const headers = rows[0].map(value=>value.replace(/^\uFEFF/,"").toLowerCase());
      const index = (name:string) => headers.indexOf(name);
      const nameAt=index("name"), categoryAt=index("category"), unitAt=index("unit");
      if (nameAt<0 || categoryAt<0 || unitAt<0) { setCatalogImportMessage("Required CSV columns: name, category, unit. Optional: image_url, description."); return; }
      const imageAt=index("image_url"), descriptionAt=index("description");
      const {data:categoryRows,error:categoryError} = await supabase.from("categories").select("id,name");
      if (categoryError) { setCatalogImportMessage("Could not load categories: "+categoryError.message); return; }
      const categoryMap = new Map((categoryRows || []).map((item:any)=>[String(item.name).toLowerCase(),item.id]));
      const seen = new Set(masterProducts.map(item=>[item.name,item.unit,item.categories?.name || ""].join("|").toLowerCase()));
      const pending:any[] = [];
      let skipped = 0;
      for (const values of rows.slice(1)) {
        const name=(values[nameAt] || "").trim(), category=(values[categoryAt] || "").trim(), unit=(values[unitAt] || "").trim();
        const categoryId=categoryMap.get(category.toLowerCase());
        if (!name || !categoryId || !unit) { skipped++; continue; }
        const key=[name,unit,category].join("|").toLowerCase();
        if (seen.has(key)) { skipped++; continue; }
        const imageUrl=imageAt>=0 ? (values[imageAt] || "").trim() : "";
        if (imageUrl && !/^https?:\/\//i.test(imageUrl)) { skipped++; continue; }
        seen.add(key);
        pending.push({name,category_id:categoryId,unit,image_url:imageUrl || null,description:descriptionAt>=0 ? ((values[descriptionAt] || "").trim() || null) : null,active:true});
      }
      if (!pending.length) { setCatalogImportMessage("No new valid products found. Check category names and duplicate rows."); return; }
      let inserted=0;
      for (let i=0;i<pending.length;i+=100) {
        const {error} = await supabase.from("catalog_products").insert(pending.slice(i,i+100));
        if (error) { setCatalogImportMessage("Imported "+inserted+" products before an error: "+error.message); await refreshMasterProducts(); return; }
        inserted += pending.slice(i,i+100).length;
      }
      await refreshMasterProducts();
      setCatalogImportMessage("Import complete: "+inserted+" products added; "+skipped+" duplicate or invalid rows skipped.");
    } catch (error:any) {
      setCatalogImportMessage("CSV import failed: "+(error?.message || "Please check the file format."));
    } finally {
      e.target.value = "";    }
  }

  async function saveMasterImage(productId:string) {
    if (!supabase || appRole !== "admin") return;
    const imageUrl = masterImageDraft.trim();
    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) { setAdminMessage("Please enter a valid image URL starting with https://"); return; }
    const {error} = await supabase.from("catalog_products").update({image_url:imageUrl || null}).eq("id",productId);
    if (error) { setAdminMessage("Could not update catalogue image: " + error.message); return; }
    setMasterProducts(current=>current.map(item=>item.id===productId?{...item,image_url:imageUrl || null}:item));
    setEditingMasterImageId(null);
    setMasterImageDraft("");
    setAdminMessage("Catalogue image updated. New seller listings will use this image by default.");
  }

  async function refreshVerificationDocuments() {
    if (!supabase || !shop?.id || !userId) return;
    const {data,error} = await supabase.from("seller_verification_documents").select("id,shop_id,owner_id,document_type,file_path,original_filename,mime_type,file_size,status,review_note,created_at").eq("shop_id",shop.id).order("created_at",{ascending:false});
    if (error) { setVerificationMessage(error.message); return; }
    setSellerVerificationDocs((data || []) as SellerVerificationDocument[]);
  }
  async function uploadSellerDocument(documentType:SellerVerificationDocument["document_type"],file:File) {
    if (!supabase || !shop?.id || !userId) return;
    if (!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)) { setVerificationMessage("Use a PDF, JPG, PNG or WEBP file."); return; }
    if (file.size > 10 * 1024 * 1024) { setVerificationMessage("Each document must be 10 MB or smaller."); return; }
    setUploadingDocument(documentType); setVerificationMessage("Uploading document securely…");
    const extension = file.name.split(".").pop()?.toLowerCase() || "file";
    const path = `${userId}/${shop.id}/${documentType}-${crypto.randomUUID()}.${extension}`;
    const {error:uploadError} = await supabase.storage.from("seller-verification").upload(path,file,{contentType:file.type,upsert:false});
    if (uploadError) { setVerificationMessage(uploadError.message); setUploadingDocument(null); return; }
    const existing = sellerVerificationDocs.find(doc=>doc.document_type===documentType);
    const payload = {shop_id:shop.id,owner_id:userId,document_type:documentType,file_path:path,original_filename:file.name,mime_type:file.type,file_size:file.size,status:"pending",review_note:null,reviewed_by:null,reviewed_at:null};
    const result = existing?.status==="rejected"
      ? await supabase.from("seller_verification_documents").update(payload).eq("id",existing.id)
      : await supabase.from("seller_verification_documents").insert(payload);
    if (result.error) { await supabase.storage.from("seller-verification").remove([path]); setVerificationMessage(result.error.message); setUploadingDocument(null); return; }
    setVerificationMessage("Document uploaded. It is waiting for admin review."); setUploadingDocument(null); await refreshVerificationDocuments();
  }
  async function refreshAdminVerificationDocuments() {
    if (!supabase || appRole !== "admin") return;
    const {data,error} = await supabase.from("seller_verification_documents").select("id,shop_id,owner_id,document_type,file_path,original_filename,mime_type,file_size,status,review_note,created_at").order("created_at",{ascending:false}).limit(300);
    if (error) { setAdminMessage("Verification documents: " + error.message); return; }
    setVerificationDocs((data || []) as SellerVerificationDocument[]);
  }
  async function openVerificationDocument(path:string) {
    if (!supabase) return;
    const {data,error} = await supabase.storage.from("seller-verification").createSignedUrl(path,300);
    if (error || !data?.signedUrl) { setAdminMessage(error?.message || "Could not open document."); return; }
    window.open(data.signedUrl,"_blank","noopener,noreferrer");
  }
  async function reviewSellerDocument(doc:SellerVerificationDocument,status:"approved"|"rejected") {
    if (!supabase || appRole !== "admin") return;
    const {error} = await supabase.from("seller_verification_documents").update({status,reviewed_by:userId,reviewed_at:new Date().toISOString(),review_note:status==="approved"?"Document verified by admin.":"Please upload a corrected document."}).eq("id",doc.id);
    if (error) { setAdminMessage(error.message); return; }
    setAdminMessage("Document marked " + status + "."); await refreshAdminVerificationDocuments();
  }
  useEffect(()=>{ if (shop?.id) void refreshVerificationDocuments(); },[shop?.id]);
  useEffect(()=>{ if (appRole==="admin") void refreshAdminVerificationDocuments(); },[appRole]);

  async function refreshSellerProducts() {
    if (!supabase || !shop?.id) return;
    const {data,error} = await supabase.from("products").select("id,name,price,unit,stock_quantity,is_available,image_url,catalog_product_id,catalog_products(image_url),category_id,categories(name)").eq("shop_id",shop.id).order("created_at",{ascending:false});
    if (error) { setProductMessage(error.message); return; }
    setSellerProducts((data || []).map((product:any)=>({...product,image_url:product.image_url || product.catalog_products?.image_url || null})) as SellerProduct[]);
  }

  useEffect(() => { void refreshSellerProducts(); },[shop?.id]);

  async function addProduct(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !shop) return;
    const {data:cat,error:categoryError} = await supabase.from("categories").select("id").eq("name",productCategory).maybeSingle();
    if (categoryError) { setProductMessage(categoryError.message); return; }
    const master = masterProducts.find(item=>item.id===selectedCatalogProductId);
    const {error} = await supabase.from("products").insert({shop_id:shop.id,catalog_product_id:master?.id ?? null,name:productName.trim(),price:Number(productPrice),unit:productUnit.trim(),stock_quantity:Number(productStock),category_id:cat?.id ?? master?.category_id ?? null,image_url:productImageUrl.trim() || master?.image_url || null,is_available:Number(productStock)>0 && Number(productPrice)>0});
    if (error) { setProductMessage(error.message); return; }
    setProductMessage("Product saved to your inventory.");
    setProductName(""); setProductPrice("0"); setProductStock("0"); setProductImageUrl(""); setSelectedCatalogProductId("");
    await refreshSellerProducts();
  }

  function beginEditProduct(product:SellerProduct) {
    setEditingProductId(product.id); setEditProductName(product.name); setEditProductPrice(String(product.price)); setEditProductUnit(product.unit); setEditProductStock(String(product.stock_quantity)); setEditProductCategory(product.categories?.name || "Other"); setEditProductImageUrl(product.image_url || ""); setEditCatalogProductId(product.catalog_product_id || "");
  }

  async function saveProductEdit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !editingProductId) return;
    const {data:cat,error:categoryError} = await supabase.from("categories").select("id").eq("name",editProductCategory).maybeSingle();
    if (categoryError) { setProductMessage(categoryError.message); return; }
    const {error} = await supabase.from("products").update({catalog_product_id:editCatalogProductId || null,name:editProductName.trim(),price:Number(editProductPrice),unit:editProductUnit.trim(),stock_quantity:Number(editProductStock),category_id:cat?.id ?? null,image_url:editProductImageUrl.trim() || null,is_available:Number(editProductStock)>0 && Number(editProductPrice)>0}).eq("id",editingProductId).eq("shop_id",shop.id);
    if (error) { setProductMessage(error.message); return; }
    setProductMessage("Product updated."); setEditingProductId(null); await refreshSellerProducts();
  }

  async function deleteProduct(productId:string) {
    if (!supabase || !shop?.id) return;
    const {error} = await supabase.from("products").delete().eq("id",productId).eq("shop_id",shop.id);
    if (error) { setProductMessage(error.message); return; }
    setProductMessage("Product deleted from your inventory.");
    setSellerProducts(current => current.filter(product => product.id !== productId));
  }

  const catalogue = liveProducts ?? demoProducts;
  const shopOptions = useMemo(() => Array.from(new Set(catalogue.map(p=>p.shop))).sort((a,b)=>a.localeCompare(b)),[catalogue]);
  const shown = useMemo(() => {
    const maxPrice = priceFilter === "all" ? Infinity : Number(priceFilter);
    const filtered = catalogue.filter(p => showWishlist ? wishlist.includes(String(p.id)) : (category === "All" || p.category === category) && p.name.toLowerCase().includes(search.trim().toLowerCase()) && p.price <= maxPrice && (shopFilter === "all" || p.shop === shopFilter));
    return [...filtered].sort((a,b)=>sortBy === "price-low" ? a.price-b.price : sortBy === "price-high" ? b.price-a.price : sortBy === "name" ? a.name.localeCompare(b.name) : 0);
  },[catalogue,category,search,priceFilter,shopFilter,sortBy,showWishlist,wishlist]);
  const recentlyViewedProducts = recentlyViewed.map(id=>catalogue.find(p=>String(p.id)===id)).filter((p): p is Product => Boolean(p));
  const cartItems = catalogue.filter(p => (cart[String(p.id)] || 0) > 0);
  const count = Object.values(cart).reduce((a,b) => a+b,0);
  const total = cartItems.reduce((sum,p) => sum + p.price * (cart[String(p.id)] || 0),0);
  const cartShopId = cartItems[0]?.shopId ?? null;
  const fulfillmentSelection = useMemo(() => {
    if (!cartItems.length || cartItems.some(item=>!item.shopId)) return null;
    const quantities = cartItems.map(item=>({item,quantity:cart[String(item.id)] || 0}));
    const oneShop = new Set(cartItems.map(item=>item.shopId)).size === 1;
    const customerLat = selectedDeliveryAddress?.latitude;
    const customerLng = selectedDeliveryAddress?.longitude;
    const distanceKm = (lat1:number,lon1:number,lat2:number,lon2:number) => {
      const rad=(v:number)=>v*Math.PI/180;
      const dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
      const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
      return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    };
    if (oneShop) {
      const shop=cartItems[0];
      if (deliveryMode !== "customer_pickup") {
        if (customerLat == null || customerLng == null || shop.shopLatitude == null || shop.shopLongitude == null) return null;
        const distance=distanceKm(customerLat,customerLng,shop.shopLatitude,shop.shopLongitude);
        if (distance > (shop.shopRadiusKm || 5)) return null;
      }
      return {shopId:shop.shopId,shopName:shop.shop,items:quantities.map(({item,quantity})=>({product:item,quantity})),distanceKm:null as number|null};
    }
    if (deliveryMode === "customer_pickup" || customerLat == null || customerLng == null) return null;
    if (quantities.some(({item})=>!item.catalogProductId)) return null;
    const candidates=Array.from(new Map(catalogue.filter(p=>p.shopId && p.shopStatus==="approved" && (deliveryMode!=="shop_delivery" || p.shopDelivery)).map(p=>[p.shopId,p])).values());
    const eligible=candidates.map(candidate=>{
      if(candidate.shopLatitude==null || candidate.shopLongitude==null) return null;
      const distance=distanceKm(customerLat,customerLng,candidate.shopLatitude,candidate.shopLongitude);
      if(distance>(candidate.shopRadiusKm || 5)) return null;
      const matched=quantities.map(({item,quantity})=>{
        const variant=catalogue.find(p=>p.shopId===candidate.shopId && p.catalogProductId===item.catalogProductId && p.unit.trim().toLowerCase()===item.unit.trim().toLowerCase() && (p.stockQuantity || 0)>=quantity);
        return variant ? {product:variant,quantity} : null;
      });
      if(matched.some(item=>!item)) return null;
      return {shopId:candidate.shopId,shopName:candidate.shop,items:matched as {product:Product;quantity:number}[],distanceKm:distance};
    }).filter((value):value is {shopId:string|null;shopName:string;items:{product:Product;quantity:number}[];distanceKm:number}=>Boolean(value));
    eligible.sort((a,b)=>a.distanceKm-b.distanceKm);
    return eligible[0] || null;
  },[cartItems,cart,catalogue,selectedDeliveryAddress,deliveryMode]);
  const checkoutTotal=fulfillmentSelection ? fulfillmentSelection.items.reduce((sum,item)=>sum+item.product.price*item.quantity,0) : total;
  const freshPicks = catalogue.filter(p=>["Fruits","Vegetables"].includes(p.category)).slice(0,4);
  const dailyEssentials = catalogue.filter(p=>["Groceries","Dairy","Home Care"].includes(p.category)).slice(0,4);
  function renderProductShelf(title:string,subtitle:string,products:Product[]) {
    if (!products.length) return null;
    return <section className="product-shelf"><div className="shelf-heading"><div><div className="eyebrow">CURATED FOR YOUR DAY</div><h2>{title}</h2><p>{subtitle}</p></div><button type="button" onClick={()=>{setCategory(products[0].category);setShowWishlist(false);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}>Explore <ArrowRight size={15}/></button></div><div className="shelf-grid">{products.map(p=><article key={p.id}><button type="button" className="shelf-product" onClick={()=>openProduct(p)}>{p.imageUrl?<img src={p.imageUrl} alt={p.name}/>:<span className="shelf-emoji">{p.emoji}</span>}<b>{p.name}</b><small>{p.unit}</small></button><footer><strong>{money(p.price)}</strong>{cart[String(p.id)]?<div className="qty"><button onClick={()=>add(p,-1)}>−</button>{cart[String(p.id)]}<button onClick={()=>add(p,1)}>+</button></div>:<button className="add" onClick={()=>add(p,1)}>ADD +</button>}</footer></article>)}</div></section>;
  }

  function openProduct(product:Product) {
    setSelectedProduct(product);
    setRecentlyViewed(current=>[String(product.id),...current.filter(id=>id!==String(product.id))].slice(0,8));
  }

  function add(product:Product,delta:number) {
    const existingSameCatalog=product.catalogProductId ? cartItems.find(item=>item.catalogProductId===product.catalogProductId) : undefined;
    if (delta > 0 && cartItems.length && new Set([...cartItems.map(item=>item.shopId),product.shopId]).size > 1) {
      if (!product.catalogProductId || cartItems.some(item=>!item.catalogProductId)) {
        setCheckoutMessage("To combine products from different shops, each item must be linked to the shared catalogue. Ask the shop to link its products first.");
        return;
      }
      if (existingSameCatalog && existingSameCatalog.unit.trim().toLowerCase() !== product.unit.trim().toLowerCase()) {
        setCheckoutMessage("These products have different units. Please add the matching unit from the same catalogue item.");
        return;
      }
      if (existingSameCatalog) {
        setCart(current=>({...current,[String(existingSameCatalog.id)]:Math.max(0,(current[String(existingSameCatalog.id)] || 0)+delta)}));
        setCheckoutMessage("Added to your basket. Click2Have will look for one nearby shop with your complete basket in stock.");
        return;
      }
    }
    setCart(current => ({...current,[String(product.id)]:Math.max(0,(current[String(product.id)] || 0)+delta)}));
    setCheckoutMessage("");
  }

  async function placeOrder(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !userId) { setCheckoutMessage("Please sign in before placing an order."); return; }
    if (!cartItems.length || cartItems.some(p => !p.shopId)) { setCheckoutMessage("These are preview products. Checkout opens when a local shop publishes live inventory."); return; }
    if (!fulfillmentSelection) { setCheckoutMessage(deliveryMode==="customer_pickup" ? "Customer pickup currently requires all items to come from one shop." : "No single nearby shop is currently configured to fulfil your complete basket. Check that shops have saved GPS locations and linked matching catalogue products with enough stock."); return; }
    if (deliveryMode !== "customer_pickup") {
      const latitude = selectedDeliveryAddress?.latitude;
      const longitude = selectedDeliveryAddress?.longitude;
      if (latitude == null || longitude == null) { setCheckoutMessage("Please choose your delivery address and capture its GPS pin. We will check the selected shop’s delivery area."); return; }
    }
    setPlacingOrder(true); setCheckoutMessage("Checking stock and placing your order…");
    const {data,error} = await supabase.rpc("place_marketplace_order",{
      p_items:fulfillmentSelection.items.map(item=>({product_id:String(item.product.id),quantity:item.quantity})),
      p_recipient_name:recipientName,p_phone:deliveryPhone,p_address_line:addressLine,p_area:area,p_landmark:landmark || null,p_delivery_mode:deliveryMode,p_payment_method:checkoutPaymentMethod,
      p_latitude:deliveryMode === "customer_pickup" ? null : selectedDeliveryAddress?.latitude ?? null,
      p_longitude:deliveryMode === "customer_pickup" ? null : selectedDeliveryAddress?.longitude ?? null
    });
    setPlacingOrder(false);
    if (error) { setCheckoutMessage(error.message); return; }
    const created = Array.isArray(data) ? data[0] : data;
    if (selectedDeliveryAddress && created?.order_id) {
      const {data:orderAddress} = await supabase.from("orders").select("address_id").eq("id",created.order_id).maybeSingle();
      if (orderAddress?.address_id) await supabase.from("customer_addresses").update({label:selectedDeliveryAddress.label,latitude:selectedDeliveryAddress.latitude,longitude:selectedDeliveryAddress.longitude}).eq("id",orderAddress.address_id).eq("customer_id",userId);
    }
    setCheckoutMessage(`Order #${created?.order_number ?? ""} placed successfully. ${checkoutPaymentMethod==="wallet"?"Paid from Click2Have Wallet.":"Pay cash on delivery."}`);
    setCart({}); setCheckoutOpen(false); await refreshOrders();
    if (checkoutPaymentMethod==="wallet") await refreshWallet();
  }

  async function updateSellerOrder(orderId:string,status:string,paymentStatus?:string,deliveryFee?:number) {
    if (!supabase) return;
    setOrderMessage("Updating order…");
    const existingOrder = sellerOrders.find(order=>order.id===orderId);
    const alreadyPaid = existingOrder?.payment_status==="paid";
    const update:any = paymentStatus ? alreadyPaid ? {status} : {status,payment_status:paymentStatus} : {status};
    if (deliveryFee !== undefined) {
      if (!existingOrder || existingOrder.delivery_mode !== "shop_delivery" || existingOrder.payment_method !== "cash_on_delivery" || !Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 1000) { setOrderMessage("A shop-delivery COD fee must be between Rs. 0 and Rs. 1,000."); return; }
      update.delivery_fee = deliveryFee;
      update.total = Number(existingOrder.subtotal ?? existingOrder.total) + deliveryFee;
    }
    const {error} = await supabase.from("orders").update(update).eq("id",orderId);
    if (error) { setOrderMessage(error.message); return; }
    setOrderMessage(deliveryFee !== undefined ? "Order accepted. Shop delivery fee confirmed at " + money(deliveryFee) + "." : paymentStatus === "paid" ? alreadyPaid ? "Pickup confirmed. Payment was already completed online." : "Pickup confirmed and cash payment recorded." : "Order status updated.");
    await refreshOrders();
  }

  return <div className="shell">
    <div className="top">LOCAL SHOPS · QUICK DELIVERIES · NEPALGUNJ</div>
    <header>
      <a className="brand" href="/" aria-label="Click2Have home"><img src="/logo.svg" alt="Click2Have — Everything you need, just a click away" style={{width:"220px",height:"54px",objectFit:"contain",display:"block"}} /></a>
      {(!userEmail || appRole==="customer") && <label className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products..."/></label>}
      {(!userEmail || appRole==="customer") && <button type="button" className="header-location" aria-label="Choose delivery location" onClick={()=>setLocationOpen(true)}><MapPin size={19}/><span><small>Delivering to</small><strong>{area || "Choose location"} <span className="location-chevron">⌄</span></strong></span></button>}
      {(!userEmail || appRole==="customer") && <div className="header-actions">
        <div className="header-account-wrap">
          <button className="header-account-trigger" aria-expanded={headerAccountOpen} onClick={()=>setHeaderAccountOpen(v=>!v)}><span className="account-person">♙</span><span>Account</span><span className="account-chevron">⌄</span></button>
          {headerAccountOpen && <div className="header-account-dropdown">
            <div className="account-dropdown-heading"><b>{userEmail || "Welcome to Click2Have"}</b><small>{userEmail ? "Your shopping account" : "Sign in to manage your orders"}</small></div>
            {installPrompt && !isInstalled && <button type="button" onClick={()=>{setHeaderAccountOpen(false);void installApp();}}>＋ <span>Install app</span></button>}
            <button type="button" onClick={()=>{setHeaderAccountOpen(false);setShowWishlist(true);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><Heart size={17}/> <span>Saved items ({wishlist.length})</span></button>
            {!userEmail && <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAuthMode("signin");setAuthMessage("");setAuthOpen(true);}}>↪ <span>Sign in / Create account</span></button>}
            {userEmail && <>
              <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAccountView("home");setShowAccountPage(true);requestAnimationFrame(()=>document.getElementById("account")?.scrollIntoView({behavior:"smooth"}));}}><Store size={17}/> <span>My Account</span></button>
              <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAccountView("orders");setShowAccountPage(true);requestAnimationFrame(()=>document.getElementById("account")?.scrollIntoView({behavior:"smooth"}));}}><PackageCheck size={17}/> <span>My orders</span></button>
              <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAccountView("addresses");setShowAccountPage(true);requestAnimationFrame(()=>document.getElementById("account")?.scrollIntoView({behavior:"smooth"}));}}><MapPin size={17}/> <span>Saved addresses</span></button>
              <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAccountView("wallet");setShowAccountPage(true);requestAnimationFrame(()=>document.getElementById("account")?.scrollIntoView({behavior:"smooth"}));}}>◉ <span>My wallet</span></button>
              <button type="button" onClick={()=>{setHeaderAccountOpen(false);setAccountView("profile");setShowAccountPage(true);requestAnimationFrame(()=>document.getElementById("account")?.scrollIntoView({behavior:"smooth"}));}}>♙ <span>Profile & settings</span></button>
            </>}
          </div>}
        </div>
        <button type="button" className="header-cart" onClick={()=>setCheckoutOpen(true)}><ShoppingCart size={19}/><span>Cart</span><b>{count}</b></button>
      </div>}
    </header>
    {locationOpen && <LocationPicker userId={userId} onClose={()=>setLocationOpen(false)} onSelect={address=>{setSelectedDeliveryAddress(address);setRecipientName(address.recipient_name);setDeliveryPhone(address.phone);setAddressLine(address.address_line);setArea(address.area);setLandmark(address.landmark || "");setCheckoutMessage("Delivery address selected.");}}/>}

    <main>
      {(!userEmail || appRole==="customer") && <><section className="hero">
        <div><div className="eyebrow">YOUR CITY. YOUR SHOPS.</div><h1>Good things<br/><em>are closer</em><br/>than you think.</h1><p>Discover everyday essentials from shops around Nepalgunj. Order in a few taps and get them delivered to your door.</p><a className="cta" href="#products">Start shopping <ArrowRight size={17}/></a><div className="proof"><Store/> Shop directly from local businesses <span>·</span><Bike/> Flexible delivery</div></div>
        <div className="hero-visual"><div className="orbit"></div><div className="bag">🛍️</div><aside className="float f1">🏪 &nbsp; Local shops</aside><aside className="float f2">🛵 &nbsp; On its way!</aside><aside className="float f3">🥑 &nbsp; Fresh picks</aside></div>
      </section>

      <section className="trust"><div><Store/><span><b>Shop local</b><small>Real neighbourhood stores</small></span></div><div><Bike/><span><b>Flexible delivery</b><small>Our riders or shop delivery</small></span></div><div><Clock3/><span><b>Quick fulfilment</b><small>Direct from the seller</small></span></div></section>

      <section className="quick-categories"><div className="quick-heading"><div><div className="eyebrow">FIND IT FAST</div><h2>Shop by category</h2></div><button onClick={()=>{setCategory("All");document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}>View all <ArrowRight size={15}/></button></div><div className="category-tiles">{categories.filter(c=>c!=="All" && c!=="Other").map(c=><button key={c} className={category===c?"active":""} onClick={()=>{setCategory(c);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><span>{categoryEmojis[c] || "🛍️"}</span><b>{c}</b></button>)}</div></section>

      <section className="delivery-promise"><div className="delivery-promise-icon">🛵</div><div><b>Local shops, convenient delivery</b><span>Choose a Click2Have rider, shop delivery or pickup at checkout.</span></div><span className="delivery-area"><MapPin size={15}/> Nepalgunj</span></section>
      {renderProductShelf("Fresh picks","Fruits and vegetables from local shops.",freshPicks)}
      {renderProductShelf("Everyday essentials","The things you reach for every day.",dailyEssentials)}
      <section id="products" className="catalog">
        <div className="eyebrow">{showWishlist ? "YOUR FAVOURITES" : "A LITTLE BIT OF EVERYTHING"}</div><h2>{showWishlist ? "Your saved products" : "What do you need today?"}</h2><p>{showWishlist ? "Products you have saved for later on this device." : "Everyday essentials from shops around Nepalgunj."}</p><p className="catalog-status">{catalogMessage}</p>
        {showWishlist && <button className="outline-action" onClick={()=>setShowWishlist(false)}>Back to all products</button>}
        {!showWishlist && <nav>{categories.map(c=><button className={category===c?"selected":""} onClick={()=>setCategory(c)} key={c}>{c}</button>)}</nav>}
        {!showWishlist && <div className="catalog-filters" style={{display:"flex",flexWrap:"wrap",gap:"10px",alignItems:"center",margin:"16px 0"}}>
          <label style={{fontSize:"13px",fontWeight:600}}>Sort by <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{marginLeft:"6px",padding:"10px",border:"1px solid #d5dce3",borderRadius:"9px"}}><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name: A to Z</option></select></label>
          <label style={{fontSize:"13px",fontWeight:600}}>Price <select value={priceFilter} onChange={e=>setPriceFilter(e.target.value)} style={{marginLeft:"6px",padding:"10px",border:"1px solid #d5dce3",borderRadius:"9px"}}><option value="all">Any price</option><option value="50">Under Rs. 50</option><option value="100">Under Rs. 100</option><option value="250">Under Rs. 250</option><option value="500">Under Rs. 500</option></select></label>
          <label style={{fontSize:"13px",fontWeight:600}}>Shop <select value={shopFilter} onChange={e=>setShopFilter(e.target.value)} style={{marginLeft:"6px",padding:"10px",border:"1px solid #d5dce3",borderRadius:"9px"}}><option value="all">All shops</option>{shopOptions.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
          <button className="outline-action" onClick={()=>{setSearch("");setCategory("All");setSortBy("recommended");setPriceFilter("all");setShopFilter("all");}}>Clear filters</button>
          <span style={{fontSize:"13px",color:"#68727d"}}>{shown.length} product{shown.length===1?"":"s"} found</span>
        </div>}
        {showWishlist && <p className="shop-status">{shown.length} saved product{shown.length===1?"":"s"}</p>}
        {recentlyViewedProducts.length>0 && !showWishlist && <div style={{margin:"22px 0"}}><div className="inventory-heading"><h3>Recently viewed</h3><button type="button" className="outline-action" onClick={()=>setRecentlyViewed([])}>Clear history</button></div><div style={{display:"flex",gap:"12px",overflowX:"auto",padding:"6px 2px 14px"}}>{recentlyViewedProducts.map(p=><button key={p.id} type="button" onClick={()=>openProduct(p)} style={{minWidth:"145px",maxWidth:"165px",textAlign:"left",border:"1px solid #e5e7eb",borderRadius:"12px",padding:"10px",background:"#fff",cursor:"pointer"}}>{p.imageUrl?<img src={p.imageUrl} alt="" style={{width:"100%",height:"86px",objectFit:"cover",borderRadius:"8px"}}/>:<span style={{display:"block",fontSize:"30px"}}>{p.emoji}</span>}<b style={{display:"block",marginTop:"7px",fontSize:"13px"}}>{p.name}</b><small>{money(p.price)}</small></button>)}</div></div>}
        <div className="grid">{shown.map(p=><article key={p.id}><div className="visual" style={{position:"relative"}}>{p.imageUrl ? <img src={p.imageUrl} alt={p.name}/> : <span>{p.emoji}</span>}<small>LOCAL PICK</small><button type="button" aria-label={wishlist.includes(String(p.id))?"Remove "+p.name+" from saved products":"Save "+p.name+" to favourites"} title={wishlist.includes(String(p.id))?"Remove from saved":"Save for later"} onClick={()=>setWishlist(current=>current.includes(String(p.id))?current.filter(id=>id!==String(p.id)):[...current,String(p.id)])} style={{position:"absolute",right:"10px",top:"10px",width:"38px",height:"38px",borderRadius:"50%",border:"1px solid #e5e7eb",background:"#fff",color:wishlist.includes(String(p.id))?"#e5484d":"#4b5563",display:"grid",placeItems:"center",cursor:"pointer",boxShadow:"0 2px 8px #00000018"}}><Heart size={19} fill={wishlist.includes(String(p.id))?"currentColor":"none"}/></button></div><div className="info"><label>{p.shop}</label><h3><button type="button" onClick={()=>openProduct(p)} style={{border:0,padding:0,background:"none",font:"inherit",fontWeight:700,textAlign:"left",cursor:"pointer",color:"inherit"}}>{p.name}</button></h3><p>{p.unit}</p><button type="button" className="outline-action" onClick={()=>openProduct(p)} style={{marginBottom:"10px"}}><Eye size={14}/> Quick view</button><footer><b>{money(p.price)}</b>{cart[String(p.id)]?<div className="qty"><button onClick={()=>add(p,-1)}>−</button>{cart[String(p.id)]}<button onClick={()=>add(p,1)}>+</button></div>:<button className="add" onClick={()=>add(p,1)}>ADD +</button>}</footer></div></article>)}</div>
        {!shown.length && <p>No matching products. Try another search.</p>}
      </section>

      {checkoutOpen && (!userEmail || appRole==="customer") && <section id="checkout-panel" className="checkout-panel">
        <div className="eyebrow">YOUR BASKET</div><h2>Review your order</h2>
        {cartItems.length ? <><div className="checkout-lines">{cartItems.map(p=><div className="checkout-line" key={p.id}><span>{p.name} <small>× {cart[String(p.id)]}</small></span><b>{money(p.price*cart[String(p.id)])}</b><button onClick={()=>add(p,-cart[String(p.id)])}>Remove</button></div>)}</div><div className="checkout-total"><span>{fulfillmentSelection ? "Fulfilment shop: "+fulfillmentSelection.shopName : "Basket subtotal"}</span><b>{money(checkoutTotal)}</b></div>{new Set(cartItems.map(p=>p.shopId)).size>1 && <p className="shop-status">Looking for one shop with every item in stock. The nearest eligible shop will fulfil this order.</p>}
          {!userEmail ? <button className="auth-submit" onClick={()=>{setAuthMode("signin");setAuthOpen(true);setCheckoutMessage("Sign in to continue checkout.");}}>Sign in to checkout</button> : cartItems.some(p=>!p.shopId) ? <p className="shop-status">Preview catalogue only. Checkout will activate when a Nepalgunj shop publishes live stock.</p> : <form className="checkout-form" onSubmit={placeOrder}>
            <h3>Delivery details</h3><button type="button" className="location-checkout-trigger" onClick={()=>setLocationOpen(true)}><MapPin size={17}/><span><b>{selectedDeliveryAddress?.label || "Choose delivery address"}</b><small>{addressLine ? `${addressLine}, ${area}` : "Use GPS or select a saved address"}</small></span><span>Change</span></button><input required value={recipientName} onChange={e=>{setRecipientName(e.target.value);setSelectedDeliveryAddress(null);}} placeholder="Recipient name"/><input required value={deliveryPhone} onChange={e=>{setDeliveryPhone(e.target.value);setSelectedDeliveryAddress(null);}} placeholder="Phone number"/><input required value={addressLine} onChange={e=>{setAddressLine(e.target.value);setSelectedDeliveryAddress(null);}} placeholder="House, street and tole"/><div className="seller-fields"><input value={area} onChange={e=>{setArea(e.target.value);setSelectedDeliveryAddress(null);}} placeholder="Area / neighbourhood"/><input value={landmark} onChange={e=>{setLandmark(e.target.value);setSelectedDeliveryAddress(null);}} placeholder="Landmark (optional)"/></div>
            {deliveryMode !== "customer_pickup" && <p role="status" aria-live="polite" className="shop-status service-area-check">{selectedDeliveryAddress?.latitude != null && selectedDeliveryAddress?.longitude != null ? "✓ GPS pin selected. Click2Have will check this address against the selected shop’s delivery radius when you place the order." : "Delivery requires a GPS pin. Choose your address to check whether this shop can deliver."}</p>}
            <label className="field-label">Delivery option</label><select value={deliveryMode} onChange={e=>setDeliveryMode(e.target.value)}><option value="platform_rider">Click2Have rider (availability to be confirmed)</option><option value="shop_delivery">Shopkeeper delivery</option><option value="customer_pickup">Pick up from shop</option></select>
            <label className="field-label">Payment method</label><select value={checkoutPaymentMethod} onChange={e=>setCheckoutPaymentMethod(e.target.value as "cash_on_delivery"|"wallet")}><option value="cash_on_delivery">Cash on delivery</option><option value="wallet">Click2Have Money Wallet · Balance {money(walletBalance)}</option></select>
            <p className="shop-status">This order goes to one local shop. For shop delivery paid by cash on delivery, the seller confirms the delivery fee when accepting your order. Wallet orders currently have no additional delivery fee.</p><button className="auth-submit" disabled={placingOrder || (deliveryMode !== "customer_pickup" && (selectedDeliveryAddress?.latitude == null || selectedDeliveryAddress?.longitude == null))}>{placingOrder?"Placing order…":"Place order · "+money(checkoutTotal)}</button>
          </form>}
        </> : <p>Your cart is empty. Add products to get started.</p>}
        {checkoutMessage && <p className="auth-message">{checkoutMessage}</p>}
      </section>}

      </>}

      {userEmail && appRole === "admin" && <section className="admin-panel">
        <div className="admin-head"><div><div className="eyebrow">CLICK2HAVE OPERATIONS</div><h2>Admin dashboard</h2><p>Review local shop applications and manage shop access.</p></div><button className="outline-action" onClick={()=>void refreshAdminShops()} disabled={adminLoading}>{adminLoading?"Refreshing…":"Refresh shops"}</button></div>
        <div className="orders-block rider-admin">
          <h3>Shared master product catalogue</h3>
          <p className="shop-status">Add a product once here. Sellers can then add it to their own shop and set their own price and stock.</p>
          <form className="seller-form" onSubmit={addMasterProduct}>
            <input required value={masterProductName} onChange={e=>setMasterProductName(e.target.value)} placeholder="Master product name"/>
            <div className="seller-fields"><select required value={masterProductCategory} onChange={e=>{setMasterProductCategory(e.target.value);setMasterProductUnit(unitsFor(e.target.value,"")[0]);}}>{categories.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}</select><select required value={masterProductUnit} onChange={e=>setMasterProductUnit(e.target.value)}>{unitsFor(masterProductCategory,masterProductUnit).map(unit=><option key={unit} value={unit}>{unit}</option>)}</select></div>
            <input type="url" value={masterProductImage} onChange={e=>setMasterProductImage(e.target.value)} placeholder="Product picture URL (can be added later)"/>
            <textarea value={masterProductDescription} onChange={e=>setMasterProductDescription(e.target.value)} placeholder="Description (optional)"/>
            <button className="auth-submit">Add to master catalogue</button>
          </form>
          <div className="seller-form"><h3>Bulk import products</h3><p className="shop-status">Upload a CSV with columns: name, category, unit, image_url, description. The first three are required. Existing matching products are skipped.</p><input type="file" accept=".csv,text/csv" onChange={e=>void importMasterCatalog(e)}/>{catalogImportMessage && <p className="auth-message">{catalogImportMessage}</p>}</div>
          <div className="inventory-heading"><h3>Catalogue products ({masterProducts.length})</h3><button type="button" className="outline-action" onClick={()=>void refreshMasterProducts()}>Refresh catalogue</button></div>
          <div className="seller-fields"><input type="search" value={masterCatalogSearch} onChange={e=>setMasterCatalogSearch(e.target.value)} placeholder="Search product names..." aria-label="Search master catalogue"/><select value={masterCatalogCategory} onChange={e=>setMasterCatalogCategory(e.target.value)}><option value="All">All categories</option>{Array.from(new Set(masterProducts.map(p=>p.categories?.name || "Other"))).sort().map(name=><option key={name} value={name}>{name}</option>)}</select></div>
          <p className="shop-status">Showing {masterProducts.filter(item=>item.name.toLowerCase().includes(masterCatalogSearch.trim().toLowerCase()) && (masterCatalogCategory==="All" || (item.categories?.name || "Other")===masterCatalogCategory)).length} matching products.</p>
          {masterProducts.length ? <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))",gap:"10px"}}>{masterProducts.filter(item=>item.name.toLowerCase().includes(masterCatalogSearch.trim().toLowerCase()) && (masterCatalogCategory==="All" || (item.categories?.name || "Other")===masterCatalogCategory)).map(item=><article className="inventory-card" key={item.id}><div className="inventory-product" style={{alignItems:"center"}}>{item.image_url ? <img src={item.image_url} loading="lazy" alt={item.name} style={{width:72,height:72,objectFit:"cover",borderRadius:10,background:"#f5f6f7"}}/> : <span>🛍️</span>}<div style={{flex:1,minWidth:0}}><b>{item.name}</b><small>{item.categories?.name || "Other"} · {item.unit}</small></div><button type="button" className="outline-action" onClick={()=>{setEditingMasterImageId(item.id);setMasterImageDraft(item.image_url || "");}}>Edit photo</button></div>{editingMasterImageId===item.id && <form className="inventory-edit" onSubmit={e=>{e.preventDefault();void saveMasterImage(item.id);}}><input type="url" value={masterImageDraft} onChange={e=>setMasterImageDraft(e.target.value)} placeholder="Paste generic product photo URL"/><div className="inventory-actions"><button className="auth-submit">Save photo</button><button type="button" className="outline-action" onClick={()=>setEditingMasterImageId(null)}>Cancel</button></div></form>}</article>)}</div> : <p className="shop-status">No master products yet. Add the first product above.</p>}
        </div>
        <div className="admin-stats"><div><b>{adminShops.filter(s=>s.status==="pending").length}</b><span>Pending review</span></div><div><b>{adminShops.filter(s=>s.status==="approved").length}</b><span>Approved shops</span></div><div><b>{adminShops.filter(s=>s.status==="rejected").length}</b><span>Rejected shops</span></div></div>
        <div className="admin-shop-list">{adminShops.length ? adminShops.map(item=><article className="admin-shop-card" key={item.id}><div><div className="admin-shop-title"><b>{item.name}</b><span className={"admin-status "+item.status}>{item.status}</span></div><p>{item.address}, {item.area}</p><p>Shop phone: {item.phone}</p><p>Seller / owner: {item.owner_full_name || "Not provided"}</p><p>Seller mobile: {item.owner_phone || "Not provided"}</p>{item.description && <small>{item.description}</small>}<small>Applied {new Date(item.created_at).toLocaleDateString()}</small><div className="verification-doc-list"><b>Verification documents</b>{verificationDocs.filter(doc=>doc.shop_id===item.id).map(doc=><div key={doc.id} className="verification-doc-row"><span>{doc.document_type.replaceAll("_"," ")} · {doc.status}</span><button type="button" className="outline-action" onClick={()=>void openVerificationDocument(doc.file_path)}>View securely</button>{doc.status!=="approved" && <button type="button" className="outline-action" onClick={()=>void reviewSellerDocument(doc,"approved")}>Verify</button>}{doc.status!=="rejected" && <button type="button" className="outline-action danger-action" onClick={()=>void reviewSellerDocument(doc,"rejected")}>Reject document</button>}</div>)}{!verificationDocs.some(doc=>doc.shop_id===item.id) && <small>No documents uploaded yet.</small>}</div></div><div className="admin-actions">{item.status!=="approved" && <button onClick={()=>void moderateShop(item.id,"approved")}>Approve shop</button>}{item.status!=="rejected" && <button className="reject" onClick={()=>void moderateShop(item.id,"rejected")}>Reject</button>}{item.status==="approved" && <button className="reject" onClick={()=>void moderateShop(item.id,"suspended")}>Suspend</button>}</div></article>) : <p className="shop-status">No shop applications yet.</p>}</div>
        
        <div className="orders-block rider-admin">
          <div className="inventory-heading"><h3>Rider accounts</h3><button className="outline-action" onClick={()=>void refreshRiderAdminData()}>Refresh riders & orders</button></div>
          <p className="shop-status">Create an account using Sign up, then promote that account to Rider here. Riders can receive delivery requests only after all three verification documents are approved.</p>
          {riderProfiles.length ? riderProfiles.map(profile=><article className="inventory-card" key={profile.id}><div className="inventory-product"><div><b>{profile.full_name || "Unnamed account"}</b><span>{profile.phone || "No phone saved"}</span><small>Role: {profile.role}</small></div><div className="inventory-actions">{profile.role!=="rider" && <button className="outline-action" onClick={()=>void changeProfileRole(profile.id,"rider")}>Make rider</button>}{profile.role==="rider" && <button className="outline-action danger-action" onClick={()=>void changeProfileRole(profile.id,"customer")}>Remove rider role</button>}</div></div>{profile.role==="rider" && <div className="verification-doc-list"><b>Rider verification</b>{([{type:"owner_identity",label:"Government identity"},{type:"driving_licence",label:"Driving licence"},{type:"vehicle_registration",label:"Vehicle registration (bluebook)"}] as const).map(item=>{const doc=riderVerificationDocs.find(d=>d.rider_id===profile.id && d.document_type===item.type);return <div className="verification-doc-row" key={item.type}><span>{item.label} · {doc?.status || "not uploaded"}</span>{doc && <><button type="button" className="outline-action" onClick={()=>void openRiderVerificationDocument(doc.file_path)}>View securely</button>{doc.status!=="approved" && <button type="button" className="outline-action" onClick={()=>void reviewRiderDocument(doc,"approved")}>Verify</button>}{doc.status!=="rejected" && <button type="button" className="outline-action danger-action" onClick={()=>void reviewRiderDocument(doc,"rejected")}>Reject</button>}</>}</div>})}</div>}</article>) : <p className="shop-status">No accounts found.</p>}
        </div>
        <div className="orders-block rider-admin">
          <div className="inventory-heading"><h3>All orders ({adminOrders.length})</h3><button className="outline-action" onClick={()=>void refreshRiderAdminData()}>Refresh orders</button></div>
          <div className="seller-fields"><input type="search" value={adminOrderSearch} onChange={e=>setAdminOrderSearch(e.target.value)} placeholder="Search order, customer, shop, phone or product..." aria-label="Search all orders"/><select value={adminOrderStatus} onChange={e=>setAdminOrderStatus(e.target.value)} aria-label="Filter orders by status"><option value="all">All statuses</option>{["placed","accepted","preparing","ready_for_pickup","picked_up","delivered","cancelled"].map(status=><option key={status} value={status}>{statusLabel(status)}</option>)}</select></div>
          <div className="admin-stats">{["placed","accepted","preparing","ready_for_pickup","picked_up","delivered"].map(status=><div key={status}><b>{adminOrders.filter(order=>order.status===status).length}</b><span>{statusLabel(status)}</span></div>)}</div>
          {adminOrders.filter(order=>adminOrderStatus==="all" || order.status===adminOrderStatus).filter(order=>{const q=adminOrderSearch.trim().toLowerCase();if(!q)return true;const a=order.customer_addresses;const rider=order.delivery_assignments?.[0]?.rider;return [order.order_number,order.status,statusLabel(order.status),order.delivery_mode,statusLabel(order.delivery_mode),order.payment_method,order.payment_status,order.shops?.name,a?.recipient_name,a?.phone,a?.address_line,a?.area,a?.landmark,rider?.full_name,rider?.phone,...(order.order_items||[]).map(item=>item.product_name_snapshot)].join(" ").toLowerCase().includes(q);}).map(order=><article className="order-card" key={order.id}><div><b>Order #{order.order_number} · {money(order.total)}</b><span>{order.shops?.name || "Local shop"} · {new Date(order.created_at).toLocaleString()}</span><small>{(order.order_items||[]).map(item=>`${item.product_name_snapshot} × ${item.quantity}`).join(" · ") || "Items unavailable"}</small><small>Customer: {order.customer_addresses?.recipient_name || "Not available"} · {order.customer_addresses?.phone || "No phone"}{order.customer_addresses?.address_line ? ` · ${order.customer_addresses.address_line}, ${order.customer_addresses.area}` : ""}</small><small>Delivery: {statusLabel(order.delivery_mode)} · Payment: {statusLabel(order.payment_method || "unknown")} / {statusLabel(order.payment_status || "unknown")}</small><small>Subtotal {money(Number(order.subtotal ?? order.total))} · Delivery fee {money(Number(order.delivery_fee || 0))}</small>{order.delivery_assignments?.[0]?.rider && <small>Rider: {order.delivery_assignments[0].rider.full_name || "Name unavailable"} · {order.delivery_assignments[0].rider.phone || "No phone"}</small>}</div><div className="order-meta"><span className="status-pill">{statusLabel(order.status)}</span></div></article>)}
          {adminOrders.length===0 && <p className="shop-status">No orders found.</p>}
          {adminOrders.length>0 && adminOrders.filter(order=>(adminOrderStatus==="all" || order.status===adminOrderStatus) && (()=>{const q=adminOrderSearch.trim().toLowerCase();if(!q)return true;const a=order.customer_addresses;return [order.order_number,order.status,statusLabel(order.status),order.delivery_mode,statusLabel(order.delivery_mode),order.payment_method,order.payment_status,order.shops?.name,a?.recipient_name,a?.phone,a?.address_line,a?.area,a?.landmark,...(order.order_items||[]).map(item=>item.product_name_snapshot)].join(" ").toLowerCase().includes(q);})()).length===0 && <p className="shop-status">No orders match the selected filter.</p>}
        </div>
        <div className="orders-block rider-admin">
          <h3>Orders waiting for a Click2Have rider</h3>
          {adminLiveLocations.length>0 && <div className="orders-block"><h3>Live rider locations</h3>{adminLiveLocations.map(location=><article className="order-card" key={location.assignment_id}><div><b>Order #{location.orders?.order_number || "—"} · {riderProfiles.find(r=>r.id===location.rider_id)?.full_name || "Rider"}</b><span>{location.orders?.status || "Active delivery"} · Updated {new Date(location.updated_at).toLocaleTimeString()}</span><DeliveryMap latitude={Number(location.latitude)} longitude={Number(location.longitude)} destination={[location.orders?.customer_addresses?.address_line,location.orders?.customer_addresses?.area].filter(Boolean).join(", ")} label="Rider's current location"/></div></article>)}</div>}
          {deliveryAdminOrders.length ? deliveryAdminOrders.map(order=>{const assignedId=order.delivery_assignments?.[0]?.rider_id || "";return <article className="order-card" key={order.id}><div><b>Order #{order.order_number} · {money(order.total)}</b><span>{order.shops?.name || "Local shop"} · {statusLabel(order.status)}</span><small>{order.customer_addresses ? `Deliver to: ${order.customer_addresses.recipient_name}, ${order.customer_addresses.phone}, ${order.customer_addresses.address_line}, ${order.customer_addresses.area}${order.customer_addresses.landmark ? " · "+order.customer_addresses.landmark : ""}` : "Delivery address unavailable"}</small><small>{assignedId ? "Rider assigned" : "Waiting for rider acceptance"}</small></div><div className="seller-order-actions">{assignedId ? <span className="status-pill">Rider assigned</span> : <button onClick={()=>void sendDeliveryRequests(order.id)}>Send request to riders</button>}</div></article>}) : <p className="shop-status">No platform-rider orders are waiting at ready-for-pickup.</p>}
        </div>
        <div className="orders-block rider-admin">
          <h3>Rider commission & payouts</h3>
          <p className="shop-status">Rs. 30 is accrued for each completed platform-rider delivery. Mark a commission paid only after you have transferred the money to that rider.</p>
          {riderPayoutRows.length ? riderPayoutRows.map(item=><article className="order-card" key={item.id}><div><b>Order #{item.orders?.order_number ?? "—"} · {money(item.commission_amount || 0)} commission</b><span>{riderProfiles.find(profile=>profile.id===item.rider_id)?.full_name || "Rider account"} · {item.orders?.status || "completed"}</span><small>{item.commission_paid_at ? "Paid: "+new Date(item.commission_paid_at).toLocaleString() : "Unpaid commission"}</small></div><div className="seller-order-actions">{item.commission_paid_at ? <span className="status-pill">Paid</span> : <button onClick={()=>void markRiderCommissionPaid(item.id)}>Mark commission paid</button>}</div></article>) : <p className="shop-status">Completed rider deliveries will appear here.</p>}
        </div>
        {riderMessage && <p className="auth-message">{riderMessage}</p>}

        {adminMessage && <p className="auth-message">{adminMessage}</p>}
      </section>}


      {userEmail && appRole === "rider" && <section className="seller-dashboard">
        <div className="eyebrow">CLICK2HAVE RIDER</div><h2>Rider dashboard</h2><p>Track your assigned deliveries, completed jobs and cash collected.</p>
        <div className="verification-upload"><h3>Rider verification documents</h3><p>Upload clear copies. Files are private and visible only to you and Click2Have administrators. PDF, JPG, PNG or WEBP · maximum 10 MB each.</p>{([{type:"owner_identity",label:"Government identity document"},{type:"driving_licence",label:"Driving licence"},{type:"vehicle_registration",label:"Vehicle registration certificate (bluebook)"}] as const).map(item=>{const doc=myRiderVerificationDocs.find(d=>d.document_type===item.type);return <div className="verification-upload-row" key={item.type}><div><b>{item.label}</b><small>{doc ? `${doc.original_filename} · ${doc.status}` : "Not uploaded yet"}</small>{doc?.review_note && <small>{doc.review_note}</small>}</div>{(!doc || doc.status==="rejected") && <label className="outline-action">{uploadingDocument===item.type?"Uploading…":"Upload / replace"}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" disabled={uploadingDocument!==null} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadRiderDocument(item.type,file);e.currentTarget.value="";}} style={{display:"none"}}/></label>}</div>})}{riderVerificationMessage && <p className="auth-message">{riderVerificationMessage}</p>}{!["owner_identity","driving_licence","vehicle_registration"].every(type=>myRiderVerificationDocs.some(doc=>doc.document_type===type && doc.status==="approved")) && <p className="shop-status">All three documents must be approved before you can accept delivery requests.</p>}</div>
        <div className="admin-stats">
          <div><b>{riderAssignments.filter(a=>Boolean(a.delivered_at) || a.orders?.status==="delivered").length}</b><span>Completed deliveries</span></div>
          <div><b>{money(riderAssignments.filter(a=>(Boolean(a.delivered_at) || a.orders?.status==="delivered") && a.orders?.payment_status==="paid" && a.orders?.payment_method==="cash_on_delivery").reduce((sum,a)=>sum+Number(a.orders?.total || 0),0))}</b><span>COD recorded as collected</span></div>
          <div><b>{money(riderAssignments.filter(a=>(Boolean(a.delivered_at) || a.orders?.status==="delivered") && !a.commission_paid_at).reduce((sum,a)=>sum+Number(a.commission_amount || 0),0))}</b><span>Unpaid commission</span></div>
        </div>
        <p className="shop-status">Commission earned: {money(riderAssignments.filter(a=>Boolean(a.delivered_at) || a.orders?.status==="delivered").reduce((sum,a)=>sum+Number(a.commission_amount || 0),0))} · Paid out: {money(riderAssignments.filter(a=>a.commission_paid_at).reduce((sum,a)=>sum+Number(a.commission_amount || 0),0))}. Fixed rate: Rs. 30 per completed delivery.</p>
        <div className="inventory-heading"><h3>Incoming delivery requests</h3><button className="outline-action" onClick={()=>void refreshRiderAssignments()}>Refresh</button></div>
        {riderDeliveryRequests.length ? riderDeliveryRequests.map(request=>{const order=request.orders;return <article className="order-card seller-order" key={request.id}><div><b>Order #{order?.order_number} · {money(order?.total || 0)}</b><span>{order?.shops?.name || "Local shop"} · New request</span><small>{order?.customer_addresses ? `Deliver to: ${order.customer_addresses.recipient_name}, ${order.customer_addresses.phone}, ${order.customer_addresses.address_line}, ${order.customer_addresses.area}${order.customer_addresses.landmark ? " · "+order.customer_addresses.landmark : ""}` : "Delivery address unavailable"}</small></div><div className="seller-order-actions"><button onClick={()=>void respondToDeliveryRequest(request.id,false)}>Decline</button><button onClick={()=>void respondToDeliveryRequest(request.id,true)}>Accept delivery</button></div></article>}) : <p className="shop-status">No new delivery requests.</p>}
        <div className="inventory-heading"><h3>Active deliveries</h3><button className="outline-action" onClick={()=>void refreshRiderAssignments()}>Refresh</button></div>
        {riderAssignments.filter(a=>!a.delivered_at && a.orders?.status!=="delivered").length ? riderAssignments.filter(a=>!a.delivered_at && a.orders?.status!=="delivered").map(assignment=>{const order=assignment.orders;return <article className="order-card seller-order" key={assignment.id}><div><b>Order #{order?.order_number} · {money(order?.total || 0)}</b><span>{order?.shops?.name || "Local shop"} · {statusLabel(order?.status || "unknown")}</span><small>{order?.customer_addresses ? `Deliver to: ${order.customer_addresses.recipient_name}, ${order.customer_addresses.phone}, ${order.customer_addresses.address_line}, ${order.customer_addresses.area}${order.customer_addresses.landmark ? " · "+order.customer_addresses.landmark : ""}` : "Delivery address unavailable"}</small>{assignment.picked_up_at && <small>Picked up: {new Date(assignment.picked_up_at).toLocaleString()}</small>}{riderGps && <DeliveryMap latitude={riderGps.latitude} longitude={riderGps.longitude} destination={order?.status==="picked_up" ? [order?.customer_addresses?.address_line,order?.customer_addresses?.area].filter(Boolean).join(", ") : [order?.shops?.address,order?.shops?.area].filter(Boolean).join(", ")} label="Your live GPS location"/>}</div><div className="seller-order-actions"><span className="status-pill">{statusLabel(order?.status || "unknown")}</span>{order?.status==="ready_for_pickup" && !assignment.picked_up_at && <button onClick={()=>void updateRiderDelivery(assignment,"pickup")}>Confirm pickup</button>}{order?.status==="picked_up" && !assignment.delivered_at && <button onClick={()=>void updateRiderDelivery(assignment,"deliver")}>{order?.payment_status==="paid"?"Confirm delivery":"Delivered & cash received"}</button>}</div></article>}) : <p className="shop-status">No active deliveries right now.</p>}
        <div className="orders-block"><h3>Delivery history</h3>
          {riderAssignments.filter(a=>Boolean(a.delivered_at) || a.orders?.status==="delivered").length ? riderAssignments.filter(a=>Boolean(a.delivered_at) || a.orders?.status==="delivered").map(assignment=>{const order=assignment.orders;return <article className="order-card seller-order" key={assignment.id}><div><b>Order #{order?.order_number} · {money(order?.total || 0)}</b><span>{order?.shops?.name || "Local shop"} · Completed</span><small>{order?.created_at ? "Ordered: "+new Date(order.created_at).toLocaleString() : ""}</small>{assignment.picked_up_at && <small>Picked up: {new Date(assignment.picked_up_at).toLocaleString()}</small>}{assignment.delivered_at && <small>Delivered: {new Date(assignment.delivered_at).toLocaleString()}</small>}</div><div className="seller-order-actions"><span className="status-pill">Delivered</span><span className="shop-status">{order?.payment_method==="wallet"?"Wallet paid":order?.payment_status==="paid"?"COD paid":"Payment not marked paid"}</span></div></article>}) : <p className="shop-status">Completed deliveries will appear here.</p>}
        </div>
        <p className="shop-status">COD collected is the order value marked paid, not your rider payout. Your rider commission is Rs. 30 per completed platform-rider delivery. Contact Click2Have admin for payout; self-service withdrawals are not available yet.</p>
        {riderMessage && <p className="auth-message">{riderMessage}</p>}
      </section>}

      {(!userEmail || appRole==="customer") && <section className="seller"><div><div className="eyebrow">NEPALGUNJ, THIS IS YOUR MARKETPLACE</div><h2>Own a local shop?</h2><p>Bring your store online. Manage products, receive orders and serve more customers with Click2Have.</p></div><a href="#seller-dashboard" onClick={e=>{e.preventDefault();if(!userEmail){setAuthMode("signin");setAuthOpen(true);setAuthMessage("Sign in or create an account to register your shop.");}else{setAvailableRoles(current=>current.includes("seller")?current:[...current,"seller"]);setAppRole("seller");}}}>Become a seller <ArrowRight size={17}/></a></section>}

      {userEmail && (appRole!=="customer" || showAccountPage) && <section className="account-panel" id="account">
        <div className="account-heading"><div><div className="eyebrow">YOUR ACCOUNT</div><h2>Welcome back</h2><p>{userEmail}</p></div><button className="outline-action" onClick={signOut}><LogOut size={15}/> Sign out</button></div>
        <p className="auth-message">Available access: {availableRoles.join(" · ")}. Active dashboard: {appRole}.</p>
        {appRole==="customer" && accountView==="home" && <div className="account-profile-banner"><button type="button" className="account-avatar" onClick={()=>setAccountView("profile")} aria-label="Edit profile">👤<span>✎</span></button><button type="button" className="account-profile-copy" onClick={()=>setAccountView("profile")}><b>My Account</b><strong>{profileFullName || "Welcome to Click2Have"}</strong><small>{userPhone || userEmail}</small><span>View and edit profile ↗</span></button><span className="account-verified">✓ Account</span></div>}
        {appRole==="customer" && accountView==="home" && <nav className="account-menu" aria-label="Account menu">{([{id:"orders",icon:"📦",title:"My Orders",sub:"Track and view your purchases"},{id:"addresses",icon:"📍",title:"Saved Addresses",sub:"Manage delivery locations"},{id:"wallet",icon:"👛",title:"My Wallet",sub:"Balance and transactions"},{id:"gifts",icon:"🎁",title:"E-Gift Cards",sub:"Gift cards and vouchers"},{id:"support",icon:"❔",title:"FAQs & Support",sub:"Help with orders and payments"},{id:"privacy",icon:"🔒",title:"Account Privacy",sub:"Manage account security"}] as const).map(item=><button type="button" className="account-menu-item" key={item.id} onClick={()=>setAccountView(item.id)}><span className={"account-menu-icon account-icon-"+item.id}>{item.icon}</span><span className="account-menu-text"><b>{item.title}</b><small>{item.sub}</small></span><span className="account-menu-arrow">›</span></button>)}<button type="button" className="account-menu-item" onClick={()=>void signOut()}><span className="account-menu-icon account-icon-logout">⇥</span><span className="account-menu-text"><b>Log Out</b><small>Sign out of your account</small></span><span className="account-menu-arrow">›</span></button></nav>}
        {appRole==="customer" && accountView!=="home" && <div className="account-subheading"><button type="button" className="outline-action" onClick={()=>setAccountView("home")}>← Back to account</button><h3>{({profile:"My Profile",orders:"My Orders",addresses:"Saved Addresses",wallet:"My Wallet",gifts:"E-Gift Cards",support:"FAQs & Support",privacy:"Account Privacy"} as const)[accountView]}</h3></div>}
        {appRole==="customer" && accountView==="addresses" && <section className="account-placeholder"><span>📍</span><b>Manage delivery addresses</b><p>Save Home, Work and other locations with GPS coordinates for faster checkout.</p><button type="button" className="auth-submit" onClick={()=>setLocationOpen(true)}>Manage saved addresses</button></section>}
        {appRole==="customer" && accountView==="gifts" && <section className="account-placeholder"><span>🎁</span><b>Gift cards are coming soon</b><p>We’re preparing Click2Have gift cards and vouchers.</p></section>}
        {appRole==="customer" && accountView==="support" && <section className="account-placeholder"><span>💬</span><b>How can we help?</b><p>For help with orders, payments or your account, contact the Click2Have support team.</p><a href="mailto:support@click2have.com.np">Email support</a></section>}
        {appRole==="customer" && accountView==="privacy" && <section className="account-placeholder"><span>🔒</span><b>Account security</b><p>Your account is protected by your sign-in method. Contact support if you need help with account access or privacy.</p></section>}
        {(appRole!=="customer" || accountView==="profile") && <section className="profile-card"><div className="inventory-heading"><div><div className="eyebrow">YOUR DETAILS</div><h3>My Profile</h3></div></div><form className="seller-form" onSubmit={saveProfile}><label>Full name<input required value={profileFullName} onChange={e=>setProfileFullName(e.target.value)} placeholder="Enter your full name"/></label><label>Email address<input value={userEmail || ""} readOnly aria-label="Email address"/></label><label>Mobile number<input value={profilePhone || userPhone || "Not linked yet"} readOnly aria-label="Mobile number"/></label><button className="outline-action" type="submit" disabled={profileSaving}>{profileSaving?"Saving…":"Save profile"}</button></form>{profileMessage && <p className="auth-message">{profileMessage}</p>}</section>}{(adminMessage.startsWith("Account access lookup failed:") || adminMessage.startsWith("Admin access active. Shop list could not load:")) && <p className="auth-message">{adminMessage}</p>}{!userPhone && <div className="phone-link-panel"><b>Link your mobile number</b><p>Verify a phone number once to sign in with OTP while keeping this account and its dashboard access.</p><form onSubmit={phoneOtpSent && phoneOtpPurpose==="link" ? verifyPhoneOtp : (e)=>{e.preventDefault();void sendPhoneOtp();}}><input required type="tel" inputMode="tel" value={phoneNumber} disabled={phoneOtpSent && phoneOtpPurpose==="link"} onChange={e=>setPhoneNumber(e.target.value)} placeholder="Nepal mobile number (96/97/98XXXXXXXX)"/>{phoneOtpSent && phoneOtpPurpose==="link" && <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={phoneOtp} onChange={e=>setPhoneOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="Enter 6-digit OTP"/>}<button className="outline-action" type="submit" disabled={phoneBusy}>{phoneBusy?"Please wait…":phoneOtpSent && phoneOtpPurpose==="link"?"Verify mobile number":"Send verification OTP"}</button></form>{authMessage && phoneOtpPurpose==="link" && <p className="auth-message">{authMessage}</p>}</div>}{userPhone && <p className="shop-status">Verified mobile number: <strong>{userPhone}</strong></p>}
        {availableRoles.length > 1 && <div className="inventory-actions">{availableRoles.map(role=><button key={role} className={appRole===role?"auth-submit":"outline-action"} onClick={()=>setAppRole(role)}>{role==="admin"?"Admin dashboard":role==="rider"?"Rider dashboard":role==="seller"?"Seller dashboard":"Customer view"}</button>)}</div>}
        {appRole==="customer" && accountView==="wallet" && <section className="wallet-section">
          <div className="wallet-section-heading"><div><div className="eyebrow">YOUR MONEY, YOUR WAY</div><h2>Click2Have Wallet</h2><p>Quick, simple and secure payments for your everyday orders.</p></div><button className="outline-action" onClick={()=>void refreshWallet()}>↻ Refresh</button></div>
          <div className="wallet-balance-card">
            <div className="wallet-card-top"><span><span className="wallet-symbol">C</span> CLICK2HAVE <b>WALLET</b></span><span className="wallet-card-chip">NPR</span></div>
            <div className="wallet-balance-label">Available balance</div>
            <div className="wallet-balance-value">{money(walletBalance)}</div>
            <div className="wallet-card-bottom"><span>Use your balance at checkout</span><span>•••• &nbsp; •••• &nbsp; ••••</span></div>
            <div className="wallet-card-orbit wallet-orbit-one"></div><div className="wallet-card-orbit wallet-orbit-two"></div>
          </div>
          <div className="wallet-add-card">
            <div className="wallet-card-title"><span className="wallet-add-icon">＋</span><div><h3>Add money</h3><p>Choose an amount and your preferred payment app.</p></div></div>
            <div className="wallet-amount-label">Select amount</div>
            <div className="wallet-amount-options">{["100","200","500","1000"].map(amount=><button type="button" key={amount} className={walletAmount===amount?"selected":""} onClick={()=>setWalletAmount(amount)}>Rs. {amount}</button>)}</div>
            <label className="wallet-amount-label" htmlFor="wallet-custom-amount">Or enter another amount</label>
            <div className="wallet-custom-amount"><span>Rs.</span><input id="wallet-custom-amount" type="number" min="10" max="100000" step="1" value={walletAmount} onChange={e=>setWalletAmount(e.target.value)} placeholder="Enter amount"/></div>
            <div className="wallet-amount-label">Payment method</div>
            <div className="wallet-provider-options">
              <button type="button" className={walletProvider==="esewa"?"selected":""} onClick={()=>setWalletProvider("esewa")}><span className="wallet-provider-logo esewa-logo">e</span><span><b>eSewa</b><small>Digital wallet</small></span><i>{walletProvider==="esewa"?"✓":"○"}</i></button>
              <button type="button" className={walletProvider==="khalti"?"selected":""} onClick={()=>setWalletProvider("khalti")}><span className="wallet-provider-logo khalti-logo">K</span><span><b>Khalti</b><small>Digital wallet</small></span><i>{walletProvider==="khalti"?"✓":"○"}</i></button>
            </div>
            <button type="button" className="wallet-add-button" disabled>Continue · Coming soon</button>
            <p className="wallet-coming-note">Online top-ups will be enabled after payment provider setup.</p>
          </div>
          {walletMessage && <p className="auth-message">{walletMessage}</p>}
          <div className="wallet-history-card"><div className="wallet-history-heading"><div><h3>Recent activity</h3><p>Your latest wallet transactions</p></div><span className="wallet-history-icon">↕</span></div>
            {walletTransactions.length ? walletTransactions.map(tx=><article className="wallet-transaction" key={tx.id}><span className={"wallet-transaction-icon "+(tx.direction==="credit"?"credit":"debit")}>{tx.direction==="credit"?"↓":"↑"}</span><div className="wallet-transaction-info"><b>{tx.description}</b><small>{new Date(tx.created_at).toLocaleString()}</small></div><div className="wallet-transaction-amount"><b className={tx.direction==="credit"?"credit-text":"debit-text"}>{tx.direction==="credit"?"+":"−"}{money(Number(tx.amount))}</b><small>Balance {money(Number(tx.balance_after))}</small></div></article>) : <div className="wallet-empty"><span>↕</span><b>No transactions yet</b><p>Your wallet activity will appear here.</p></div>}
          </div>
        </section>}
        {appRole==="customer" && accountView==="orders" && <div className="orders-block"><div className="inventory-heading"><h3>Your orders</h3><button className="outline-action" onClick={()=>void refreshOrders()}>Refresh orders</button></div>{customerOrders.length ? customerOrders.map(o=>{const cancelled=o.status==="cancelled";const isPickup=o.delivery_mode==="customer_pickup";const orderSteps=isPickup?["placed","accepted","preparing","ready_for_pickup","picked_up"]:customerOrderSteps;const stepIndex=orderSteps.indexOf(o.status);const orderStepLabel=(step:string)=>isPickup&&step==="ready_for_pickup"?"Ready for collection":isPickup&&step==="picked_up"?"Collected":statusLabel(step);return <article className="order-card" key={o.id}><div><b>Order #{o.order_number}</b><span>{o.shops?.name || "Local shop"} · {new Date(o.created_at).toLocaleString()}</span><small>{(o.order_items||[]).map(i=>`${i.product_name_snapshot} × ${i.quantity}`).join(" · ")}</small><small>Delivery: {statusLabel(o.delivery_mode)} · Payment: {o.payment_method==="wallet"?"Paid via Click2Have Wallet":o.payment_status==="paid"?"COD paid":"Cash on delivery · pending"}</small><small>Subtotal {money(Number(o.subtotal ?? o.total))} · Delivery fee {money(Number(o.delivery_fee || 0))}</small>{o.delivery_mode==="platform_rider" && o.delivery_assignments?.[0]?.rider && <small>Driver: {o.delivery_assignments[0].rider.full_name || "Name not available"} · Mobile: {o.delivery_assignments[0].rider.phone || "Not available"}</small>}
        {o.delivery_mode==="platform_rider" && (o.status==="ready_for_pickup" || o.status==="picked_up") && o.delivery_assignments?.[0]?.id && customerLiveLocations[o.delivery_assignments[0].id] && <DeliveryMap latitude={Number(customerLiveLocations[o.delivery_assignments[0].id].latitude)} longitude={Number(customerLiveLocations[o.delivery_assignments[0].id].longitude)} label={"Live rider location · Order #"+o.order_number}/>}
        {o.delivery_mode==="platform_rider" && (o.status==="ready_for_pickup" || o.status==="picked_up") && o.delivery_assignments?.[0]?.id && !customerLiveLocations[o.delivery_assignments[0].id] && <small>Live rider location will appear here when the rider enables GPS during delivery.</small>}{isPickup&&o.status==="ready_for_pickup"&&<p className="shop-status" style={{marginTop:12}}>Your order is ready for collection. Please visit the shop and show your order number.</p>}{isPickup&&o.status==="picked_up"&&<p className="shop-status" style={{marginTop:12}}>Collection confirmed. Your order is complete. Thank you for shopping with Click2Have!</p>}<div style={{display:"flex",flexWrap:"wrap",gap:"6px",marginTop:"12px"}}>{orderSteps.map((step,index)=><span key={step} style={{fontSize:"11px",padding:"5px 7px",borderRadius:"20px",background:!cancelled && stepIndex>=index?"#e5f5eb":"#f1f2f3",color:!cancelled && stepIndex>=index?"#176b3a":"#69717a",fontWeight:stepIndex===index?700:500}}>{index+1}. {orderStepLabel(step)}</span>)}</div>{cancelled && <small> This order was cancelled.</small>}</div><div className="order-meta"><b>{money(o.total)}</b><span className="status-pill">{statusLabel(o.status)}</span></div></article>}) : <p className="shop-status">Your placed orders will appear here.</p>}</div>}
      </section>}

      {userEmail && appRole==="seller" && <section id="seller-dashboard" className="seller-dashboard">
        <div className="eyebrow">SELLER CENTRE</div><h2>{shop?"Your shop":"Register your Nepalgunj shop"}</h2><p>Shop applications are reviewed before products become visible to customers.</p>
        {!shop ? <form className="seller-form" onSubmit={createShop}><h3>Seller details</h3><input required value={sellerFullName} onChange={e=>setSellerFullName(e.target.value)} placeholder="Seller / owner full name"/><input required type="tel" value={sellerPhone} onChange={e=>setSellerPhone(e.target.value)} placeholder="Seller mobile number"/><h3>Shop details</h3><input required value={shopName} onChange={e=>setShopName(e.target.value)} placeholder="Shop name"/><input required type="tel" value={shopPhone} onChange={e=>setShopPhone(e.target.value)} placeholder="Shop contact phone number"/><input required value={shopAddress} onChange={e=>setShopAddress(e.target.value)} placeholder="Full shop address in Nepalgunj"/><input required value="Nepalgunj" readOnly aria-label="Shop area"/><textarea value={shopDescription} onChange={e=>setShopDescription(e.target.value)} placeholder="What does your shop sell?"/><button className="auth-submit">Submit shop for approval</button></form> : <>
          <p className="shop-status">Application status: <strong>{shop.status}</strong></p>
          <form className="seller-form" onSubmit={saveSellerProfile}><h3>Seller contact details</h3><input required value={sellerFullName} onChange={e=>setSellerFullName(e.target.value)} placeholder="Seller / owner full name"/><input required type="tel" value={sellerPhone} onChange={e=>setSellerPhone(e.target.value)} placeholder="Seller mobile number"/><button className="outline-action">Save seller details</button></form>
           <div className="verification-upload"><h3>Shop location & delivery area</h3><p>Default delivery radius is 5 km from your shop. Please capture GPS while physically standing at the shop. Admin can review shop applications separately.</p><button type="button" className="outline-action" onClick={captureShopGps}>📍 Capture shop GPS location</button><small>Shop pin: {shopLatitudeDraft && shopLongitudeDraft ? `${Number(shopLatitudeDraft).toFixed(5)}, ${Number(shopLongitudeDraft).toFixed(5)}` : "Not configured yet"}</small><label className="field-label">Delivery radius (km)</label><input type="number" min="0.5" max="25" step="0.5" value={shopRadiusDraft} onChange={e=>setShopRadiusDraft(e.target.value)}/><button type="button" className="auth-submit" onClick={()=>void saveShopDeliverySettings()}>Save shop location & radius</button>{shopLocationMessage && <p className="auth-message">{shopLocationMessage}</p>}</div>
          <div className="verification-upload"><h3>Seller verification documents</h3><p>Upload clear copies. Files are private and visible only to you and Click2Have administrators. PDF, JPG, PNG or WEBP · maximum 10 MB each.</p>{([{type:"owner_identity",label:"Owner identity document"},{type:"business_registration",label:"Business registration certificate"},{type:"pan_vat",label:"PAN / VAT certificate"}] as const).map(item=>{const doc=sellerVerificationDocs.find(d=>d.document_type===item.type);return <div className="verification-upload-row" key={item.type}><div><b>{item.label}</b><small>{doc ? `${doc.original_filename} · ${doc.status}` : "Not uploaded yet"}</small>{doc?.review_note && <small>{doc.review_note}</small>}</div>{(!doc || doc.status==="rejected") && <label className="outline-action">{uploadingDocument===item.type?"Uploading…":"Upload / replace"}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" disabled={uploadingDocument!==null} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadSellerDocument(item.type,file);e.currentTarget.value="";}} style={{display:"none"}}/></label>}</div>})}{verificationMessage && <p className="auth-message">{verificationMessage}</p>}</div>
          {shop.status==="approved" && ["owner_identity","business_registration","pan_vat"].every(type=>sellerVerificationDocs.some(doc=>doc.document_type===type && doc.status==="approved")) ? <><form className="seller-form" onSubmit={addProduct}><h3>Add inventory</h3>
            <input type="search" value={sellerCatalogSearch} onChange={e=>setSellerCatalogSearch(e.target.value)} placeholder="Search shared catalogue by product name..."/>
            <select value={selectedCatalogProductId} onChange={e=>{const id=e.target.value;const item=masterProducts.find(p=>p.id===id);setSelectedCatalogProductId(id);if(item){setProductName(item.name);setProductUnit(item.unit);setProductCategory(item.categories?.name || "Other");setProductImageUrl(item.image_url || "");}}}>
              <option value="">Choose from shared catalogue (optional)</option>
              {masterProducts.filter(item=>item.name.toLowerCase().includes(sellerCatalogSearch.trim().toLowerCase())).map(item=><option key={item.id} value={item.id}>{item.name} · {item.unit} · {item.categories?.name || "Other"}</option>)}
            </select>
            <input required value={productName} onChange={e=>setProductName(e.target.value)} placeholder="Product name"/><div className="seller-fields"><input required type="number" min="0" step="0.01" value={productPrice} onChange={e=>setProductPrice(e.target.value)} placeholder="Price (Rs.) — set later if needed"/><select required value={productUnit} onChange={e=>setProductUnit(e.target.value)}>{unitsFor(productCategory,productUnit).map(unit=><option key={unit} value={unit}>{unit}</option>)}</select></div><div className="seller-fields"><select value={productCategory} onChange={e=>{setProductCategory(e.target.value);setProductUnit(unitsFor(e.target.value,"")[0]);}}>{categories.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}</select><input required type="number" min="0" step="1" value={productStock} onChange={e=>setProductStock(e.target.value)} placeholder="Stock quantity"/></div><input type="url" value={productImageUrl} onChange={e=>setProductImageUrl(e.target.value)} placeholder="Product image URL (optional)"/><button className="auth-submit">Save product</button></form>
            <div className="inventory-block"><div className="inventory-heading"><h3>Your products ({sellerProducts.length})</h3><button type="button" className="outline-action" onClick={()=>void refreshSellerProducts()}>Refresh inventory</button></div>{sellerProducts.length ? sellerProducts.map(product=><article className="inventory-card" key={product.id}>{editingProductId===product.id ? <form className="inventory-edit" onSubmit={saveProductEdit}><select value={editCatalogProductId} onChange={e=>{const id=e.target.value;const item=masterProducts.find(p=>p.id===id);setEditCatalogProductId(id);if(item){setEditProductName(item.name);setEditProductUnit(item.unit);setEditProductCategory(item.categories?.name || "Other");if(item.image_url)setEditProductImageUrl(item.image_url);}}}><option value="">Not linked to shared catalogue</option>{masterProducts.map(item=><option key={item.id} value={item.id}>{item.name} · {item.unit} · {item.categories?.name || "Other"}</option>)}</select><input required value={editProductName} onChange={e=>setEditProductName(e.target.value)} placeholder="Product name"/><div className="seller-fields"><input required type="number" min="0" step="0.01" value={editProductPrice} onChange={e=>setEditProductPrice(e.target.value)}/><select required value={editProductUnit} onChange={e=>setEditProductUnit(e.target.value)}>{unitsFor(editProductCategory,editProductUnit).map(unit=><option key={unit} value={unit}>{unit}</option>)}</select></div><div className="seller-fields"><select value={editProductCategory} onChange={e=>{setEditProductCategory(e.target.value);setEditProductUnit(unitsFor(e.target.value,"")[0]);}}>{categories.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}</select><input required type="number" min="0" step="1" value={editProductStock} onChange={e=>setEditProductStock(e.target.value)}/></div><input type="url" value={editProductImageUrl} onChange={e=>setEditProductImageUrl(e.target.value)} placeholder="Product image URL (optional)"/><div className="inventory-actions"><button className="auth-submit">Save changes</button><button type="button" className="outline-action" onClick={()=>setEditingProductId(null)}>Cancel</button></div></form> : <><div className="inventory-product"><div><b>{product.name}</b><span>{money(product.price)} · {product.unit} · {product.categories?.name || "Other"}</span><small>Stock: {product.stock_quantity} · {product.is_available && product.stock_quantity>0 ? "Available to customers" : "Hidden from customers"}</small></div><div className="inventory-actions"><button type="button" className="outline-action" onClick={()=>beginEditProduct(product)}>Edit</button><button type="button" className="outline-action danger-action" onClick={()=>void deleteProduct(product.id)}>Delete</button></div></div></>}</article>) : <p className="shop-status">No products yet. Add your first product above.</p>}</div>
            <div className="orders-block"><div className="inventory-heading"><h3>Incoming orders ({sellerOrders.length})</h3><button type="button" className="outline-action" onClick={()=>void refreshOrders()}>Refresh orders</button></div><input type="search" value={sellerOrderSearch} onChange={e=>setSellerOrderSearch(e.target.value)} placeholder="Search order number, customer, phone, product or status..." aria-label="Search incoming seller orders" style={{width:"100%",maxWidth:"520px",margin:"8px 0 14px",padding:"12px",border:"1px solid #d5dce3",borderRadius:"10px",fontSize:"14px"}}/>{sellerOrders.length ? sellerOrders.filter(o=>{const q=sellerOrderSearch.trim().toLowerCase();if(!q)return true;const address=o.customer_addresses;const haystack=[o.order_number,o.status,statusLabel(o.status),o.delivery_mode,statusLabel(o.delivery_mode),address?.recipient_name,address?.phone,address?.address_line,address?.area,address?.landmark,...(o.order_items||[]).map(i=>i.product_name_snapshot)].join(" ").toLowerCase();return haystack.includes(q);}).map(o=><article className="order-card seller-order" key={o.id}><div><b>Order #{o.order_number} · {money(o.total)}</b><span>{new Date(o.created_at).toLocaleString()} · {statusLabel(o.delivery_mode)}</span><small>{(o.order_items||[]).map(i=>`${i.product_name_snapshot} × ${i.quantity}`).join(" · ")}</small><small>Subtotal {money(Number(o.subtotal ?? o.total))} · Delivery fee {money(Number(o.delivery_fee || 0))}</small>{o.customer_addresses && <small>Deliver to: {o.customer_addresses.recipient_name}, {o.customer_addresses.phone}, {o.customer_addresses.address_line}, {o.customer_addresses.area}{o.customer_addresses.landmark ? ` · ${o.customer_addresses.landmark}` : ""}</small>}</div><div className="seller-order-actions"><span className="status-pill">{statusLabel(o.status)}</span>{o.status==="placed" && o.delivery_mode==="shop_delivery" && o.payment_method==="cash_on_delivery" ? <><label className="field-label">Confirm delivery fee (Rs. 0–1,000)</label><input type="number" min="0" max="1000" step="5" value={sellerDeliveryFeeDrafts[o.id] ?? String(o.delivery_fee ?? 0)} onChange={e=>setSellerDeliveryFeeDrafts(current=>({...current,[o.id]:e.target.value}))} aria-label={"Delivery fee for order "+o.order_number}/><button onClick={()=>updateSellerOrder(o.id,"accepted",undefined,Number(sellerDeliveryFeeDrafts[o.id] ?? o.delivery_fee ?? 0))}>Accept & confirm fee</button></> : o.status==="placed" && <button onClick={()=>updateSellerOrder(o.id,"accepted")}>Accept order</button>}{o.status==="accepted" && <button onClick={()=>updateSellerOrder(o.id,"preparing")}>Start preparing</button>}{o.status==="preparing" && <button onClick={()=>updateSellerOrder(o.id,"ready_for_pickup")}>Ready for pickup</button>}{o.status==="ready_for_pickup" && o.delivery_mode==="shop_delivery" && <button onClick={()=>updateSellerOrder(o.id,"delivered",o.payment_method==="cash_on_delivery"?"paid":undefined)}>{o.payment_method==="cash_on_delivery"?"Mark delivered & cash received":"Mark delivered"}</button>}{o.status==="ready_for_pickup" && o.delivery_mode==="customer_pickup" && <button onClick={()=>updateSellerOrder(o.id,"picked_up","paid")}>Confirm pickup & cash received</button>}</div></article>) : <p className="shop-status">New customer orders will appear here.</p>}{sellerOrders.length>0 && sellerOrders.filter(o=>{const q=sellerOrderSearch.trim().toLowerCase();if(!q)return true;const a=o.customer_addresses;return [o.order_number,o.status,statusLabel(o.status),o.delivery_mode,statusLabel(o.delivery_mode),a?.recipient_name,a?.phone,a?.address_line,a?.area,a?.landmark,...(o.order_items||[]).map(i=>i.product_name_snapshot)].join(" ").toLowerCase().includes(q);}).length===0 && <p className="shop-status">No orders match “{sellerOrderSearch}”.</p>}</div>
          </> : <p>Complete all three seller verification documents and wait for admin approval before adding products or receiving orders.</p>}
        </>}
        {(shopMessage||productMessage||orderMessage) && <p className="auth-message">{shopMessage || productMessage || orderMessage}</p>}
      </section>}

      {(!userEmail || appRole==="customer") && <section className="how"><div className="eyebrow">SIMPLE AS 1, 2, 3</div><h2>Local shopping, made easy.</h2><div className="steps"><div><b>01</b><h3>Find what you need</h3><p>Browse products from nearby shops.</p></div><div><b>02</b><h3>Place your order</h3><p>Choose essentials and confirm delivery.</p></div><div><b>03</b><h3>Get it at your door</h3><p>Your shop or a Click2Have rider delivers.</p></div></div></section>}
    </main>

    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand-column"><a className="brand" href="/" aria-label="Click2Have home"><img src="/logo.svg" alt="Click2Have — Everything you need, just a click away" style={{width:"220px",height:"54px",objectFit:"contain",display:"block"}} /></a><p>Everyday essentials from neighbourhood shops in Nepalgunj. Shop local, conveniently.</p><span className="footer-local-note"><MapPin size={14}/> Starting in Nepalgunj, growing across Nepal.</span></div>
        <div className="footer-link-column"><h3>Customer care</h3>
          <button onClick={()=>{setAccountView("orders");document.getElementById("account")?.scrollIntoView({behavior:"smooth"});}}>My orders</button>
          <button onClick={()=>{setLocationOpen(true);}}>Delivery locations</button>
          <button onClick={()=>{setAccountView("support");document.getElementById("account")?.scrollIntoView({behavior:"smooth"});}}>Help & support</button>
          <button onClick={()=>{setAccountView("privacy");document.getElementById("account")?.scrollIntoView({behavior:"smooth"});}}>Privacy & account</button>
        </div>
        <div className="footer-link-column"><h3>Partner with us</h3>
          <a href="#seller">Become a seller</a><a href="#seller">Seller information</a>
          <button onClick={()=>{setAuthMode("signin");setAuthMessage("");setAuthOpen(true);}}>Rider / partner sign in</button>
        </div>
        <div className="footer-category-column"><h3>Popular categories</h3><div>{["Groceries","Vegetables","Fruits","Dairy","Snacks","Bakery","Beverages","Home care"].map(item=><button key={item} onClick={()=>{setCategory(item);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}>{item}</button>)}</div></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Click2Have · Nepalgunj, Nepal</span><span>Closer shops. Easier days.</span></div>
    </footer>
    {selectedProduct && <div className="auth-backdrop" onClick={()=>setSelectedProduct(null)}><section className="auth-card" onClick={e=>e.stopPropagation()} style={{maxWidth:"520px",width:"min(520px,calc(100% - 28px))"}}><button className="auth-close" onClick={()=>setSelectedProduct(null)} aria-label="Close"><X size={18}/></button>{selectedProduct.imageUrl?<img src={selectedProduct.imageUrl} alt={selectedProduct.name} style={{width:"100%",height:"220px",objectFit:"cover",borderRadius:"12px"}}/>:<div style={{fontSize:"64px",textAlign:"center",padding:"30px"}}>{selectedProduct.emoji}</div>}<div className="eyebrow">{selectedProduct.category} · {selectedProduct.shop}</div><h2>{selectedProduct.name}</h2><p>{selectedProduct.unit}</p><h3>{money(selectedProduct.price)}</h3><button className="auth-submit" onClick={()=>{add(selectedProduct,1);setSelectedProduct(null);}}>Add to cart</button></section></div>}
    {authOpen && <div className="auth-backdrop" onClick={()=>setAuthOpen(false)}><section className="auth-card" onClick={e=>e.stopPropagation()}><button className="auth-close" onClick={()=>setAuthOpen(false)} aria-label="Close">×</button><div className="eyebrow">WELCOME TO CLICK2HAVE</div><h2>{authMethod==="phone"?"Mobile number login":authMode==="signup"?"Create your account":"Sign in"}</h2><p>Shop from local businesses around Nepalgunj.</p><div className="auth-method-switch"><button type="button" className={authMethod==="email"?"active":""} onClick={()=>{setAuthMethod("email");setAuthMessage("");}}>Email & password</button><button type="button" className={authMethod==="phone"?"active":""} onClick={()=>{setAuthMethod("phone");setAuthMessage("");setPhoneOtpSent(false);}}>Mobile OTP</button></div>{authMethod==="email" ? <><form onSubmit={submitAuth}>{authMode==="signup" && <input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Full name"/>}<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/><input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (at least 6 characters)"/><button type="submit" className="auth-submit"> {authMode==="signup"?"Create account":"Sign in"} </button></form><button className="auth-switch" onClick={()=>{setAuthMode(authMode==="signup"?"signin":"signup");setAuthMessage("");}}>{authMode==="signup"?"Already registered? Sign in":"New to Click2Have? Create an account"}</button></> : <><form onSubmit={phoneOtpSent?verifyPhoneOtp:(e)=>{e.preventDefault();void sendPhoneOtp();}}>{!phoneOtpSent && !userId && <input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Full name (for new customers)"/>}<input required type="tel" inputMode="tel" value={phoneNumber} disabled={phoneOtpSent} onChange={e=>setPhoneNumber(e.target.value)} placeholder="Nepal mobile number (96/97/98XXXXXXXX)"/>{phoneOtpSent && <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={phoneOtp} onChange={e=>setPhoneOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="Enter 6-digit OTP"/>}<button type="submit" className="auth-submit" disabled={phoneBusy}>{phoneBusy?"Please wait…":phoneOtpSent?"Verify & sign in":"Send OTP"}</button></form>{phoneOtpSent && <button className="auth-switch" onClick={()=>{setPhoneOtpSent(false);setPhoneOtp("");setAuthMessage("");}}>Change mobile number</button>}</>}{authMessage && <p className="auth-message">{authMessage}</p>}</section></div>}
    {count>0 && (!userEmail || appRole==="customer") && <div className="cartbar"><span>{count} items · {money(total)}</span><button onClick={()=>setCheckoutOpen(v=>!v)}> {checkoutOpen?"Hide checkout":"Review cart"} <ArrowRight size={16}/></button></div>}
  </div>;
}