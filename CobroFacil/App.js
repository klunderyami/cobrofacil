import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Linking, SafeAreaView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cobrofacil_v1';
const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);
const paidOf = (d) => d.payments.reduce((s, p) => s + p.amount, 0);
const balance = (d) => Math.max(0, d.amount - paidOf(d));
const overdue = (d) => balance(d) > 0 && d.due && d.due < today();

export default function App() {
  const [debts, setDebts] = useState([]);
  const [tab, setTab] = useState('pending');
  const [form, setForm] = useState(false);
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ client: '', phone: '', concept: '', amount: '', due: '' });
  const [pay, setPay] = useState('');

  useEffect(() => { AsyncStorage.getItem(KEY).then(v => v && setDebts(JSON.parse(v))).catch(() => {}); }, []);
  const save = (list) => { setDebts(list); AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => Alert.alert('Error', 'No se pudo guardar.')); };

  const totals = useMemo(() => ({
    pending: debts.reduce((s, d) => s + balance(d), 0),
    overdue: debts.filter(overdue).reduce((s, d) => s + balance(d), 0),
    collected: debts.reduce((s, d) => s + paidOf(d), 0),
  }), [debts]);

  const list = debts.filter(d => tab === 'pending' ? balance(d) > 0 : balance(d) === 0)
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));

  const add = () => {
    const amount = parseFloat(f.amount.replace(',', '.'));
    if (!f.client.trim() || !(amount > 0)) return Alert.alert('Faltan datos', 'Escribe el cliente y un monto mayor a 0.');
    if (f.due && !/^\d{4}-\d{2}-\d{2}$/.test(f.due)) return Alert.alert('Fecha inválida', 'Usa el formato AAAA-MM-DD, por ejemplo 2026-12-31.');
    save([{ id: String(Date.now()), client: f.client.trim(), phone: f.phone.replace(/\D/g, ''), concept: f.concept.trim(), amount, due: f.due, payments: [], created: today() }, ...debts]);
    setF({ client: '', phone: '', concept: '', amount: '', due: '' }); setForm(false);
  };

  const addPayment = () => {
    const a = parseFloat(pay.replace(',', '.'));
    if (!(a > 0)) return Alert.alert('Monto inválido', 'Escribe un abono mayor a 0.');
    const cur = debts.find(d => d.id === sel.id);
    const amt = Math.min(a, balance(cur));
    const upd = debts.map(d => d.id === sel.id ? { ...d, payments: [...d.payments, { amount: amt, date: today() }] } : d);
    save(upd); setPay(''); setSel(upd.find(d => d.id === sel.id));
  };

  const remind = (d) => {
    const msg = `Hola ${d.client}, te recuerdo amablemente tu saldo pendiente de ${money(balance(d))}${d.concept ? ' por ' + d.concept : ''}${d.due ? ' con vencimiento ' + d.due : ''}. ¡Gracias!`;
    if (d.phone) Linking.openURL(`https://wa.me/${d.phone}?text=${encodeURIComponent(msg)}`).catch(() => Share.share({ message: msg }));
    else Share.share({ message: msg });
  };

  const exportCsv = () => {
    const rows = ['Cliente,Concepto,Monto,Pagado,Saldo,Vence'].concat(debts.map(d => [d.client, d.concept, d.amount, paidOf(d), balance(d), d.due].map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')));
    Share.share({ message: rows.join('\n'), title: 'CobroFácil.csv' });
  };

  const wipe = () => Alert.alert('Borrar todos los datos', 'Se eliminarán todas tus deudas y abonos. No se puede deshacer.', [
    { text: 'Cancelar', style: 'cancel' }, { text: 'Borrar', style: 'destructive', onPress: () => save([]) }]);

  const del = (d) => Alert.alert('Eliminar', `¿Eliminar a ${d.client}?`, [
    { text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => { save(debts.filter(x => x.id !== d.id)); setSel(null); } }]);

  const cur = sel && debts.find(d => d.id === sel.id);

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <Text style={s.title}>CobroFácil</Text>
        <Text style={s.sub}>Tus cuentas por cobrar, bajo control</Text>
        <View style={s.cards}>
          <Card label="Por cobrar" v={money(totals.pending)} c="#1d4ed8" />
          <Card label="Vencido" v={money(totals.overdue)} c="#dc2626" />
          <Card label="Cobrado" v={money(totals.collected)} c="#16a34a" />
        </View>
      </View>
      <View style={s.tabs}>
        {[['pending', 'Pendientes'], ['paid', 'Pagadas']].map(([k, l]) => (
          <TouchableOpacity key={k} style={[s.tab, tab === k && s.tabOn]} onPress={() => setTab(k)}>
            <Text style={[s.tabT, tab === k && { color: '#fff' }]}>{l}</Text>
          </TouchableOpacity>))}
      </View>
      <FlatList data={list} keyExtractor={d => d.id} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListEmptyComponent={<Text style={s.empty}>{tab === 'pending' ? 'No tienes cobros pendientes.\nToca “+ Nueva deuda” para agregar uno.' : 'Aún no hay cuentas pagadas.'}</Text>}
        renderItem={({ item: d }) => (
          <TouchableOpacity style={s.item} onPress={() => setSel(d)}>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{d.client}</Text>
              <Text style={s.meta}>{d.concept || 'Sin concepto'}</Text>
              {!!d.due && <Text style={[s.meta, overdue(d) && { color: '#dc2626', fontWeight: '700' }]}>{overdue(d) ? 'Vencida: ' : 'Vence: '}{d.due}</Text>}
            </View>
            <Text style={s.amt}>{money(balance(d))}</Text>
          </TouchableOpacity>)} />
      <View style={s.bar}>
        <TouchableOpacity style={s.fab} onPress={() => setForm(true)}><Text style={s.fabT}>+ Nueva deuda</Text></TouchableOpacity>
        <TouchableOpacity style={s.ghost} onPress={exportCsv}><Text style={s.ghostT}>Exportar</Text></TouchableOpacity>
        <TouchableOpacity style={s.ghost} onPress={wipe}><Text style={[s.ghostT, { color: '#dc2626' }]}>Borrar datos</Text></TouchableOpacity>
      </View>

      <Modal visible={form} animationType="slide">
        <SafeAreaView style={s.root}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 20 }}>
          <Text style={s.title}>Nueva deuda</Text>
          {[['client', 'Cliente *'], ['phone', 'WhatsApp (con lada, ej. 522281234567)'], ['concept', 'Concepto'], ['amount', 'Monto *'], ['due', 'Vence (AAAA-MM-DD)']].map(([k, p]) => (
            <TextInput key={k} style={s.input} placeholder={p} value={f[k]} onChangeText={t => setF({ ...f, [k]: t })}
              keyboardType={k === 'amount' ? 'decimal-pad' : k === 'phone' ? 'phone-pad' : 'default'} />))}
          <TouchableOpacity style={s.fab} onPress={add}><Text style={s.fabT}>Guardar</Text></TouchableOpacity>
          <TouchableOpacity style={{ padding: 16 }} onPress={() => setForm(false)}><Text style={{ textAlign: 'center', color: '#64748b' }}>Cancelar</Text></TouchableOpacity>
        </KeyboardAvoidingView></SafeAreaView>
      </Modal>

      <Modal visible={!!cur} animationType="slide">
        {cur && <SafeAreaView style={s.root}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 20 }}>
          <Text style={s.title}>{cur.client}</Text>
          <Text style={s.meta}>{cur.concept}</Text>
          <Text style={s.big}>Saldo {money(balance(cur))}</Text>
          <Text style={s.meta}>Total {money(cur.amount)} · Abonado {money(paidOf(cur))}</Text>
          {balance(cur) > 0 && <>
            <TextInput style={s.input} placeholder="Monto del abono" keyboardType="decimal-pad" value={pay} onChangeText={setPay} />
            <TouchableOpacity style={s.fab} onPress={addPayment}><Text style={s.fabT}>Registrar abono</Text></TouchableOpacity>
            <TouchableOpacity style={[s.fab, { backgroundColor: '#16a34a', marginTop: 10 }]} onPress={() => remind(cur)}><Text style={s.fabT}>Enviar recordatorio</Text></TouchableOpacity></>}
          <Text style={[s.name, { marginTop: 20 }]}>Historial de abonos</Text>
          <FlatList data={cur.payments} keyExtractor={(p, i) => String(i)} ListEmptyComponent={<Text style={s.meta}>Sin abonos.</Text>}
            renderItem={({ item }) => <Text style={s.meta}>{item.date} — {money(item.amount)}</Text>} />
          <TouchableOpacity style={{ padding: 12 }} onPress={() => del(cur)}><Text style={{ textAlign: 'center', color: '#dc2626' }}>Eliminar deuda</Text></TouchableOpacity>
          <TouchableOpacity style={{ padding: 12 }} onPress={() => setSel(null)}><Text style={{ textAlign: 'center', color: '#64748b' }}>Cerrar</Text></TouchableOpacity>
        </KeyboardAvoidingView></SafeAreaView>}
      </Modal>
    </SafeAreaView>
  );
}

const Card = ({ label, v, c }) => <View style={s.card}><Text style={s.cl}>{label}</Text><Text style={[s.cv, { color: c }]}>{v}</Text></View>;
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8fafc' }, header: { padding: 20, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' }, sub: { color: '#64748b', marginBottom: 12 },
  cards: { flexDirection: 'row', gap: 8 }, card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 10, elevation: 1, shadowOpacity: 0.06, shadowRadius: 4 },
  cl: { fontSize: 11, color: '#64748b' }, cv: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#e2e8f0', borderRadius: 10, padding: 3 },
  tab: { flex: 1, padding: 9, borderRadius: 8, alignItems: 'center' }, tabOn: { backgroundColor: '#1d4ed8' }, tabT: { fontWeight: '700', color: '#334155' },
  item: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: '#0f172a' }, meta: { color: '#64748b', marginTop: 2 }, amt: { fontSize: 16, fontWeight: '800', color: '#1d4ed8' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 50, lineHeight: 22 },
  bar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e2e8f0' },
  fab: { flex: 1, backgroundColor: '#1d4ed8', padding: 14, borderRadius: 12, alignItems: 'center' }, fabT: { color: '#fff', fontWeight: '800' },
  ghost: { padding: 10 }, ghostT: { color: '#1d4ed8', fontWeight: '700', fontSize: 13 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 13, marginVertical: 6, fontSize: 16 },
  big: { fontSize: 30, fontWeight: '800', color: '#1d4ed8', marginVertical: 8 },
});