import React, { useState, useEffect } from 'react';
import { TrendingUp, Bell, RefreshCw, Plus, X, AlertCircle, Globe, Send } from 'lucide-react';

const POPULAR_CURRENCIES = [
  { code: 'USD', name: { en: 'US Dollar', zh: '美元' }, symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: { en: 'Euro', zh: '欧元' }, symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', name: { en: 'British Pound', zh: '英镑' }, symbol: '£', flag: '🇬🇧' },
  { code: 'JPY', name: { en: 'Japanese Yen', zh: '日元' }, symbol: '¥', flag: '🇯🇵' },
  { code: 'CNY', name: { en: 'Chinese Yuan', zh: '人民币' }, symbol: '¥', flag: '🇨🇳' },
  { code: 'AUD', name: { en: 'Australian Dollar', zh: '澳元' }, symbol: 'A$', flag: '🇦🇺' },
  { code: 'CAD', name: { en: 'Canadian Dollar', zh: '加元' }, symbol: 'C$', flag: '🇨🇦' },
  { code: 'CHF', name: { en: 'Swiss Franc', zh: '瑞郎' }, symbol: 'CHF', flag: '🇨🇭' },
  { code: 'HKD', name: { en: 'Hong Kong Dollar', zh: '港币' }, symbol: 'HK$', flag: '🇭🇰' },
  { code: 'KRW', name: { en: 'South Korean Won', zh: '韩元' }, symbol: '₩', flag: '🇰🇷' },
];

const T = {
  en: { title: 'Real-Time Currency Converter', subtitle: 'Accurate, Real-Time, Global Currency Conversion', lastUpdate: 'Last Update', refresh: 'Refresh', convertAmount: 'Amount', convertResult: 'Result', currentRate: 'Rate', multiCurrency: 'Multi-Currency', add: 'Add', priceAlerts: 'Alerts', hideAlerts: 'Hide', setupAlerts: 'Setup', createNewAlert: 'New Alert', editAlert: 'Edit', baseCurrency: 'Base', targetCurrency: 'Target', condition: 'When', above: 'Above', below: 'Below', targetRate: 'Rate', email: 'Email', addAlert: 'Add', updateAlert: 'Update', cancelEdit: 'Cancel', noAlerts: 'No alerts', rate: 'Rate', statusMonitoring: 'Monitoring', statusSent: 'Sent', statusCancelled: 'Cancelled', testEmail: 'Test', testSuccess: 'Test sent!', testError: 'Test failed', backendError: 'Backend offline', delete: 'Delete' },
  zh: { title: '实时汇率转换器', subtitle: '精准、实时、全球货币转换', lastUpdate: '更新', refresh: '刷新', convertAmount: '金额', convertResult: '结果', currentRate: '汇率', multiCurrency: '多币种', add: '添加', priceAlerts: '提醒', hideAlerts: '隐藏', setupAlerts: '设置', createNewAlert: '新提醒', editAlert: '编辑', baseCurrency: '基准', targetCurrency: '目标', condition: '条件', above: '高于', below: '低于', targetRate: '汇率', email: '邮箱', addAlert: '添加', updateAlert: '更新', cancelEdit: '取消', noAlerts: '无提醒', rate: '汇率', statusMonitoring: '监控中', statusSent: '已发送', statusCancelled: '已取消', testEmail: '测试', testSuccess: '发送成功!', testError: '发送失败', backendError: '后端离线', delete: '删除' }
};

const API = 'http://localhost:3001/api/send-email';

export default function App() {
  const [lang, setLang] = useState('en');
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('CNY');
  const [rates, setRates] = useState({});
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [showAlerts, setShowAlerts] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ baseCurrency: 'USD', targetCurrency: 'CNY', targetRate: '', email: '', condition: 'above', status: 'monitoring' });
  const [error, setError] = useState('');
  const [multi, setMulti] = useState(['EUR', 'GBP', 'JPY']);
  const [backend, setBackend] = useState(true);

  const t = T[lang];

  useEffect(() => {
    load('currency-alerts', setAlerts);
    load('preferred-language', (v) => setLang(v || 'en'));
    checkBackend();
  }, []);

  const checkBackend = async () => {
    try {
      const res = await fetch(API.replace('/send-email', '/health'));
      setBackend(res.ok);
    } catch { setBackend(false); }
  };

  const load = (key, setter) => {
    try {
      const val = localStorage.getItem(key);
      if (val) setter(JSON.parse(val));
    } catch { }
  };

  const save = (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { }
  };

  const fetchRates = async (base = 'USD') => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${base}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const r = { [base]: 1, ...data.rates };
      setRates(r);
      setLastUpdate(new Date(data.date));
      checkAlerts(r, base);
    } catch {
      try {
        const res = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${base.toLowerCase()}.json`);
        const data = await res.json();
        const r = { [base]: 1 };
        Object.keys(data[base.toLowerCase()]).forEach(k => r[k.toUpperCase()] = data[base.toLowerCase()][k]);
        setRates(r);
        setLastUpdate(new Date(data.date));
        checkAlerts(r, base);
      } catch { setError('Failed to fetch rates'); }
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchRates(from);
    const int = setInterval(() => fetchRates(from), 60000);
    return () => clearInterval(int);
  }, [from]);

  const checkAlerts = async (r, base) => {
    for (const a of alerts) {
      if (a.status !== 'monitoring' || a.baseCurrency !== base) continue;
      const rate = r[a.targetCurrency];
      if (!rate) continue;
      const trigger = a.condition === 'above' ? rate >= parseFloat(a.targetRate) : rate <= parseFloat(a.targetRate);
      if (trigger) {
        await sendEmail(a.email, 'Alert', `${a.baseCurrency}→${a.targetCurrency} ${a.condition} ${a.targetRate}! Now: ${rate.toFixed(4)}`);
        const updated = alerts.map(x => x.id === a.id ? { ...x, status: 'sent' } : x);
        setAlerts(updated);
        save('currency-alerts', updated);
      }
    }
  };

  const sendEmail = async (to, subj, msg) => {
    if (!backend) return false;
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, subject: subj, message: msg }) });
      return res.ok;
    } catch { return false; }
  };

  const testEmail = async () => {
    if (!form.email) return alert('Enter email first');
    if (!backend) return alert(t.backendError);
    const ok = await sendEmail(form.email, 'Test', 'This is a test email!');
    alert(ok ? t.testSuccess : t.testError);
  };

  const conv = amount && rates[to] ? (parseFloat(amount) * rates[to]).toFixed(2) : '0.00';
  const rate = rates[to] ? rates[to].toFixed(4) : '0.0000';

  const swap = () => { setFrom(to); setTo(from); };

  const edit = (a) => {
    setEditing(a.id);
    setForm({ baseCurrency: a.baseCurrency, targetCurrency: a.targetCurrency, targetRate: a.targetRate, email: a.email, condition: a.condition, status: a.status });
    setShowAlerts(true);
  };

  const cancel = () => {
    setEditing(null);
    setForm({ baseCurrency: 'USD', targetCurrency: 'CNY', targetRate: '', email: '', condition: 'above', status: 'monitoring' });
  };

  const addUpdate = () => {
    if (!form.targetRate || !form.email) return alert('Fill all fields');
    if (editing) {
      const updated = alerts.map(a => a.id === editing ? { ...a, ...form, status: 'monitoring' } : a);
      setAlerts(updated);
      save('currency-alerts', updated);
      setEditing(null);
    } else {
      const updated = [...alerts, { ...form, id: Date.now(), status: 'monitoring', createdAt: new Date().toISOString() }];
      setAlerts(updated);
      save('currency-alerts', updated);
    }
    setForm({ baseCurrency: 'USD', targetCurrency: 'CNY', targetRate: '', email: '', condition: 'above', status: 'monitoring' });
  };

  const cancelAlert = (id) => {
    const updated = alerts.map(a => a.id === id ? { ...a, status: 'cancelled' } : a);
    setAlerts(updated);
    save('currency-alerts', updated);
  };

  const remove = (id) => {
    const updated = alerts.filter(a => a.id !== id);
    setAlerts(updated);
    save('currency-alerts', updated);
  };

  const addM = () => {
    const avail = POPULAR_CURRENCIES.find(c => !multi.includes(c.code) && c.code !== from);
    if (avail) setMulti([...multi, avail.code]);
  };

  const removeM = (code) => setMulti(multi.filter(c => c !== code));

  const getInfo = (code) => POPULAR_CURRENCIES.find(c => c.code === code) || { name: { en: code, zh: code }, flag: '🌍', symbol: code };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto py-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <TrendingUp className="w-10 h-10 text-indigo-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{t.title}</h1>
          </div>
          <p className="text-gray-600">{t.subtitle}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">{t.lastUpdate}: {lastUpdate ? lastUpdate.toLocaleString() : '...'}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => fetchRates(from)} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {t.refresh}
              </button>
              <button onClick={() => { const n = lang === 'en' ? 'zh' : 'en'; setLang(n); save('preferred-language', n); }} className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-gray-200 rounded-lg hover:border-indigo-300">
                <Globe className="w-4 h-4 text-indigo-600" />
                {lang === 'en' ? '中文' : 'EN'}
              </button>
            </div>
          </div>

          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700"><AlertCircle className="w-5 h-5" />{error}</div>}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t.convertAmount}</label>
            <div className="flex gap-4">
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none text-lg" />
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none bg-white text-lg">
                {POPULAR_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-center -my-2 relative z-10">
            <button onClick={swap} className="bg-white border-2 border-indigo-200 rounded-full p-3 hover:bg-indigo-50 shadow-lg"><RefreshCw className="w-5 h-5 text-indigo-600" /></button>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t.convertResult}</label>
            <div className="flex gap-4">
              <div className="flex-1 px-4 py-3 border-2 border-indigo-200 rounded-xl bg-indigo-50 text-lg font-semibold text-indigo-900">{conv}</div>
              <select value={to} onChange={(e) => setTo(e.target.value)} className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none bg-white text-lg">
                {POPULAR_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-gradient-to-r from-indigo-100 to-purple-100 rounded-xl p-4 text-center">
            <p className="text-sm text-gray-600 mb-1">{t.currentRate}</p>
            <p className="text-2xl font-bold text-indigo-900">1 {from} = {rate} {to}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">{t.multiCurrency}</h2>
            <button onClick={addM} className="flex items-center gap-1 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 text-sm"><Plus className="w-4 h-4" />{t.add}</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {multi.map(code => {
              const info = getInfo(code);
              const r = rates[code] || 0;
              const c = (parseFloat(amount || 0) * r).toFixed(2);
              return (
                <div key={code} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 relative">
                  <button onClick={() => removeM(code)} className="absolute top-2 right-2 text-gray-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">{info.flag}</span>
                    <div><p className="font-semibold text-gray-800">{code}</p><p className="text-xs text-gray-600">{info.name[lang]}</p></div>
                  </div>
                  <p className="text-2xl font-bold text-indigo-900 mt-2">{info.symbol} {c}</p>
                  <p className="text-xs text-gray-500 mt-1">{t.rate}: {r.toFixed(4)}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2"><Bell className="w-6 h-6 text-indigo-600" /><h2 className="text-xl font-bold text-gray-800">{t.priceAlerts}</h2></div>
            <button onClick={() => setShowAlerts(!showAlerts)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">{showAlerts ? t.hideAlerts : t.setupAlerts}</button>
          </div>

          {!backend && <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2 text-yellow-700"><AlertCircle className="w-5 h-5" />{t.backendError}</div>}

          {showAlerts && (
            <div className="mb-6 p-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-blue-100">
              <h3 className="font-semibold mb-4 text-gray-800 text-lg">{editing ? t.editAlert : t.createNewAlert}</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">{t.baseCurrency}</label>
                  <select value={form.baseCurrency} onChange={(e) => setForm({ ...form, baseCurrency: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none">
                    {POPULAR_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code} - {c.name[lang]}</option>)}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">{lang === 'en' ? 'The currency to monitor' : '要监控的基准货币'}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">{t.targetCurrency}</label>
                  <select value={form.targetCurrency} onChange={(e) => setForm({ ...form, targetCurrency: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none">
                    {POPULAR_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code} - {c.name[lang]}</option>)}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">{lang === 'en' ? 'The target currency' : '目标货币'}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">{t.condition}</label>
                  <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none">
                    <option value="above">{t.above}</option>
                    <option value="below">{t.below}</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">{lang === 'en' ? 'Trigger when rate goes above/below' : '当汇率高于/低于时触发'}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">{t.targetRate}</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={form.targetRate}
                    onChange={(e) => setForm({ ...form, targetRate: e.target.value })}
                    placeholder={lang === 'en' ? 'e.g., 7.2000' : '例如: 7.2000'}
                    className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">{lang === 'en' ? 'The exchange rate threshold' : '汇率阈值'}</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-2">{t.email}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder={lang === 'en' ? 'your@email.com' : '你的邮箱@example.com'}
                    className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">{lang === 'en' ? 'Email to receive notifications' : '接收通知的邮箱地址'}</p>
                </div>
              </div>

              <div className="mb-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                <p className="text-sm font-semibold text-blue-900 mb-2">{lang === 'en' ? '📌 Example' : '📌 示例'}</p>
                <p className="text-sm text-blue-800">
                  {lang === 'en'
                    ? 'If you set USD → CNY, Above 7.2000, you will receive an email when 1 USD exceeds 7.2 CNY.'
                    : '如果设置 USD → CNY，高于 7.2000，当 1 美元超过 7.2 人民币时会收到邮件通知。'
                  }
                </p>
              </div>

              <div className="flex gap-2">
                <button onClick={addUpdate} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold transition-colors">
                  <Plus className="w-4 h-4 inline mr-2" />
                  {editing ? t.updateAlert : t.addAlert}
                </button>
                {editing && (
                  <button onClick={cancel} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-semibold transition-colors">
                    {t.cancelEdit}
                  </button>
                )}
                <button onClick={testEmail} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold transition-colors">
                  <Send className="w-4 h-4 inline mr-2" />
                  {t.testEmail}
                </button>
              </div>
            </div>
          )}

          {alerts.length > 0 ? (
            <div className="space-y-3">
              {alerts.map(a => (
                <div key={a.id} className="p-4 rounded-xl border-2 border-gray-200 bg-white hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800 mb-1">{getInfo(a.baseCurrency).flag} {a.baseCurrency} → {getInfo(a.targetCurrency).flag} {a.targetCurrency}</p>
                      <p className="text-sm text-gray-600">{a.condition === 'above' ? t.above : t.below} {a.targetRate} | {a.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${a.status === 'monitoring' ? 'bg-blue-100 text-blue-700' : a.status === 'sent' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {a.status === 'monitoring' ? t.statusMonitoring : a.status === 'sent' ? t.statusSent : t.statusCancelled}
                      </span>
                      {a.status === 'monitoring' && <button onClick={() => edit(a)} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold hover:bg-indigo-200">{t.editAlert}</button>}
                      <button onClick={() => remove(a.id)} className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-200">{lang === 'en' ? 'Delete' : '删除'}</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">{t.noAlerts}</p>
          )}
        </div>
      </div>
    </div>
  );
}
