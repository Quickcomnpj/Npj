import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { MapPin, LocateFixed, Plus, Trash2, Star, X, Check } from "lucide-react";
import { supabase } from "./lib/supabase";

export type DeliveryAddress = {
  id?: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  area: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  is_default?: boolean;
};

const emptyAddress = (): DeliveryAddress => ({
  label: "Home", recipient_name: "", phone: "", address_line: "", area: "Nepalgunj",
  landmark: "", latitude: null, longitude: null, is_default: false
});

export function LocationPicker({ userId, onSelect, onClose }: {
  userId: string | null;
  onSelect: (address: DeliveryAddress) => void;
  onClose: () => void;
}) {
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [draft, setDraft] = useState<DeliveryAddress>(emptyAddress());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [locating, setLocating] = useState(false);

  async function loadAddresses() {
    if (!supabase || !userId) { setAddresses([]); return; }
    setLoading(true);
    const { data, error } = await supabase.from("customer_addresses")
      .select("id,label,recipient_name,phone,address_line,area,landmark,latitude,longitude,is_default")
      .eq("customer_id", userId).order("is_default", { ascending: false }).order("label");
    setLoading(false);
    if (error) { setMessage("Could not load saved addresses: " + error.message); return; }
    setAddresses((data || []) as DeliveryAddress[]);
  }

  useEffect(() => { void loadAddresses(); }, [userId]);

  const mapUrl = useMemo(() => {
    if (draft.latitude == null || draft.longitude == null) return "";
    const d = 0.008;
    const bbox = [draft.longitude-d,draft.latitude-d,draft.longitude+d,draft.latitude+d].join("%2C");
    return "https://www.openstreetmap.org/export/embed.html?bbox=" + bbox + "&layer=mapnik&marker=" + draft.latitude + "%2C" + draft.longitude;
  }, [draft.latitude, draft.longitude]);

  function useCurrentLocation() {
    if (!navigator.geolocation) { setMessage("Location is not supported by this browser."); return; }
    setLocating(true); setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(position => {
      setDraft(current => ({ ...current, latitude: position.coords.latitude, longitude: position.coords.longitude }));
      setLocating(false); setMessage("Location pin added. Please confirm your house, street and area.");
    }, error => {
      setLocating(false);
      setMessage(error.code === error.PERMISSION_DENIED ? "Location permission was denied. Allow location access in your browser settings, or enter your address manually." : "Could not get your location. Please try again or enter your address manually.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  function choose(address: DeliveryAddress) {
    onSelect(address);
    onClose();
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.recipient_name.trim() || !draft.phone.trim() || !draft.address_line.trim() || !draft.area.trim()) {
      setMessage("Please complete the recipient, phone, street address and area."); return;
    }
    if (!userId || !supabase) {
      onSelect(draft); onClose(); return;
    }
    setSaving(true); setMessage("");
    const payload = {
      customer_id: userId, label: draft.label.trim() || "Other",
      recipient_name: draft.recipient_name.trim(), phone: draft.phone.trim(),
      address_line: draft.address_line.trim(), area: draft.area.trim(),
      landmark: draft.landmark.trim() || null, latitude: draft.latitude,
      longitude: draft.longitude, is_default: draft.is_default || addresses.length === 0
    };
    const result = editingId
      ? await supabase.from("customer_addresses").update(payload).eq("id", editingId).eq("customer_id", userId).select().single()
      : await supabase.from("customer_addresses").insert(payload).select().single();
    setSaving(false);
    if (result.error) { setMessage("Could not save address: " + result.error.message); return; }
    const saved = result.data as DeliveryAddress;
    setAddresses(current => editingId
      ? current.map(item => item.id === editingId ? saved : (saved.is_default ? { ...item, is_default: false } : item))
      : [...current.map(item => saved.is_default ? { ...item, is_default: false } : item), saved]);
    choose(saved);
  }

  async function removeAddress(id: string) {
    if (!supabase || !userId) return;
    const { error } = await supabase.from("customer_addresses").delete().eq("id", id).eq("customer_id", userId);
    if (error) { setMessage("Could not delete address: " + error.message); return; }
    setAddresses(current => current.filter(item => item.id !== id));
    setMessage("Address deleted.");
  }

  async function makeDefault(address: DeliveryAddress) {
    if (!supabase || !userId || !address.id) return;
    const { error: clearError } = await supabase.from("customer_addresses").update({ is_default: false }).eq("customer_id", userId);
    if (clearError) { setMessage("Could not update default address: " + clearError.message); return; }
    const { error } = await supabase.from("customer_addresses").update({ is_default: true }).eq("id", address.id).eq("customer_id", userId);
    if (error) { setMessage("Could not update default address: " + error.message); return; }
    setAddresses(current => current.map(item => ({ ...item, is_default: item.id === address.id })));
  }

  return <div className="location-overlay" role="dialog" aria-modal="true" aria-label="Choose delivery location">
    <section className="location-dialog">
      <header className="location-dialog-head">
        <div><span className="eyebrow">DELIVERY LOCATION</span><h2>Where should we deliver?</h2><p>Choose a saved address or add a new delivery location.</p></div>
        <button type="button" className="location-close" onClick={onClose} aria-label="Close location selector"><X size={20}/></button>
      </header>
      {userId && <div className="location-saved-list">
        <div className="location-section-title"><b>Saved addresses</b><span>{addresses.length} saved</span></div>
        {loading ? <p className="shop-status">Loading your addresses…</p> : addresses.length === 0 ? <p className="shop-status">No saved addresses yet. Add your first delivery location below.</p> : addresses.map(address => <article className="location-saved-card" key={address.id}>
          <div className="location-saved-icon"><MapPin size={18}/></div>
          <div className="location-saved-copy"><b>{address.label} {address.is_default && <span className="location-default">DEFAULT</span>}</b><span>{address.address_line}, {address.area}</span><small>{address.recipient_name} · {address.phone}</small></div>
          <div className="location-saved-actions"><button type="button" onClick={() => choose(address)} className="location-use-button">Deliver here</button><button type="button" aria-label="Edit address" onClick={() => { setDraft({ ...emptyAddress(), ...address, landmark: address.landmark || "" }); setEditingId(address.id || null); setMessage(""); }}>Edit</button><button type="button" aria-label="Delete address" onClick={() => address.id && void removeAddress(address.id)}><Trash2 size={15}/></button>{!address.is_default && <button type="button" onClick={() => void makeDefault(address)} aria-label="Set as default"><Star size={15}/></button>}</div>
        </article>)}
      </div>}
      <form className="location-form" onSubmit={saveAddress}>
        <div className="location-section-title"><b>{editingId ? "Edit address" : "Add a delivery address"}</b><span>Required fields marked *</span></div>
        <button type="button" className="location-gps-button" onClick={useCurrentLocation} disabled={locating}><LocateFixed size={18}/>{locating ? "Finding your location…" : "Use my current location"}</button>
        {mapUrl ? <div className="location-map-preview"><iframe title="Selected delivery location map" src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade"/><small><Check size={13}/> GPS pin captured. Confirm your written address below.</small></div> : <p className="location-map-hint">Use GPS to add a map pin. You can also enter your address manually.</p>}
        <div className="location-form-grid">
          <label>Save as *<select value={draft.label} onChange={e => setDraft(v => ({ ...v, label: e.target.value }))}><option>Home</option><option>Work</option><option>Other</option></select></label>
          <label>Recipient name *<input required value={draft.recipient_name} onChange={e => setDraft(v => ({ ...v, recipient_name: e.target.value }))} placeholder="Who will receive the order?"/></label>
          <label>Phone number *<input required type="tel" value={draft.phone} onChange={e => setDraft(v => ({ ...v, phone: e.target.value }))} placeholder="Contact number"/></label>
          <label>House, street and tole *<input required value={draft.address_line} onChange={e => setDraft(v => ({ ...v, address_line: e.target.value }))} placeholder="House no., street, tole"/></label>
          <label>Area / neighbourhood *<input required value={draft.area} onChange={e => setDraft(v => ({ ...v, area: e.target.value }))} placeholder="e.g. Tribhuvan Chowk"/></label>
          <label>Landmark (optional)<input value={draft.landmark} onChange={e => setDraft(v => ({ ...v, landmark: e.target.value }))} placeholder="Nearby landmark"/></label>
        </div>
        {userId && <label className="location-default-check"><input type="checkbox" checked={Boolean(draft.is_default)} onChange={e => setDraft(v => ({ ...v, is_default: e.target.checked }))}/> Set as my default delivery address</label>}
        <div className="location-form-actions"><button type="button" className="outline-action" onClick={() => { setDraft(emptyAddress()); setEditingId(null); setMessage(""); }}>Clear</button><button type="submit" className="auth-submit" disabled={saving}>{saving ? "Saving…" : userId ? "Save & use this address" : "Use this address"}</button></div>
        {message && <p className="auth-message">{message}</p>}
      </form>
      <p className="location-coverage-note">Nepalgunj service-area boundaries are not configured yet. Saving a pin does not guarantee delivery; shop and rider availability must still be confirmed.</p>
    </section>
  </div>;
}
