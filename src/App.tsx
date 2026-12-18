import { useState } from 'react'
import { calculateStaffing, funnels, funnelLabels, months } from './domain/report'
import './App.css'

const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

function OrbitArt() {
  return (
    <svg className="orbit-art" viewBox="0 0 400 240" fill="none" aria-hidden="true">
      <ellipse cx="207" cy="120" rx="164" ry="51" transform="rotate(-22 207 120)" />
      <ellipse cx="207" cy="120" rx="164" ry="51" transform="rotate(22 207 120)" />
      <ellipse cx="207" cy="120" rx="164" ry="51" transform="rotate(65 207 120)" />
      <circle cx="84" cy="51" r="11" className="orbit-dot" />
      <circle cx="346" cy="154" r="6" className="orbit-dot" />
      <path d="m300 23 7 19 20 7-20 7-7 20-7-20-20-7 20-7z" className="orbit-star" />
      <path d="m73 161 7 24 24 7-24 7-7 24-7-24-24-7 24-7z" className="orbit-star" />
    </svg>
  )
}

function App() {
  const [monthIndex, setMonthIndex] = useState(2)
  const [funnel, setFunnel] = useState<'warm' | 'hot'>('warm')
  const [managers, setManagers] = useState(7)
  const [reserve, setReserve] = useState(20)
  const [showRecommendation, setShowRecommendation] = useState(false)
  const month = months[monthIndex]
  const model = calculateStaffing(managers, reserve)
  const growth = (month.warm / months[0].warm - 1) * 100

  function revealRecommendation() {
    setShowRecommendation(true)
    window.setTimeout(() => document.getElementById('recommendation')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  return (
    <div className="report">
      <header className="topbar">
        <a className="wordmark" href="#overview">nova<span>skill</span><i /></a>
        <span className="report-label">Люди. Процессы. Результат.</span>
        <span className="date">Июнь — август 2026</span>
      </header>
      <main>
        <section id="overview" className="section hero">
          <div className="eyebrow">● Решение об отделе продаж · 01 / 06</div>
          <div className="hero-grid">
            <div>
              <h1>Своя команда.<br /><span>Начать с пилота.</span></h1>
              <p className="lead">Поток растёт, а первое касание занимает 8 часов 40 минут. Проверим свою команду с вечерним покрытием, прежде чем полностью заменять подрядчика.</p>
              <button className="primary" onClick={revealRecommendation} aria-controls="recommendation" aria-expanded={showRecommendation}>Показать рекомендацию <span aria-hidden="true">↗</span></button>
            </div>
            <aside className="decision-card">
              <OrbitArt />
              <span className="eyebrow">Базовый сценарий</span>
              <div className="decision-number">7<span>в смене</span></div>
              <div className="decision-row"><span>Штат при 5/2</span><strong>10 человек</strong></div>
              <div className="decision-row"><span>С резервом {reserve}%</span><strong>{model.staffWithReserve} человек</strong></div>
              <p>Оценка операционной потребности. Экономия не рассчитана: данных о стоимости команд нет.</p>
            </aside>
          </div>
          <div className="period-row"><span>Данные за месяц</span><div className="segmented" aria-label="Месяц отчёта">{months.map((m, i) => <button key={m.label} aria-pressed={monthIndex === i} onClick={() => setMonthIndex(i)}>{m.label}</button>)}</div></div>
          <div className="kpi-grid" aria-live="polite">
            <article><span>Тёплых контактов / день</span><strong>{month.warm}</strong><small>{month.label} · входящий поток</small></article>
            <article><span>Горячих заявок / день</span><strong>{month.hot}</strong><small>{month.label} · отдельный показатель</small></article>
            <article><span>Рост тёплого потока к июню</span><strong>{growth > 0 ? '+' : ''}{fmt.format(growth)}<em>%</em></strong><small>Сравнение средних за день</small></article>
            <article><span>Контактов приходят вечером</span><strong>64<em>%</em></strong><small>18:30–22:30 · за весь период</small></article>
          </div>
        </section>

        <section className="section" aria-labelledby="demand-title">
          <div className="section-heading"><div><div className="eyebrow">02 / 06 · Динамика</div><h2 id="demand-title">Поток почти удвоился.</h2></div><p>Среднее число новых тёплых контактов в день. Выбранный месяц выделен цветом.</p></div>
          <div className="demand-grid">
            <div className="chart" role="img" aria-label={months.map(m => `${m.label}: ${m.warm} тёплых контактов в день`).join('; ')}><div className="bars">{months.map((m, i) => <div className="bar-column" key={m.label}><strong>{m.warm}</strong><div className={`bar ${i === monthIndex ? 'selected' : ''}`} style={{ height: `${m.warm / 176 * 180}px` }} /><span>{m.label}</span></div>)}</div></div>
            <aside className="peak-card"><div className="eyebrow">Запуски: отдельная нагрузка</div><div className="peak-number">420<span>контактов / день в среднем</span></div><dl><div><dt>Максимальный поток</dt><dd>690</dd></div><div><dt>Пик горячих заявок</dt><dd>86</dd></div><div><dt>Длительность пика</dt><dd>2 дня</dd></div></dl><p>Резерв на отсутствие сотрудников не заменяет план покрытия запусков.</p></aside>
          </div>
        </section>

        <section className="section" aria-labelledby="service-title">
          <div className="section-heading"><div><div className="eyebrow">03 / 06 · Текущая работа</div><h2 id="service-title">Контакты ждут человека.</h2></div><p>Быстрое первое касание и вечернее покрытие нужно проверить в пилоте.</p></div>
          <div className="service-grid">
            <article className="latency-card"><span>Медиана первого касания</span><strong>8<small>ч</small>40<small>мин</small></strong><div className="service-line"><span>Ответ за 15 минут</span><b>6%</b></div><div className="track"><span style={{ width: '6%' }} /></div><div className="service-line"><span>Ответ за 3 рабочих часа</span><b>34%</b></div><div className="track"><span style={{ width: '34%' }} /></div><p>На 65% входящих сообщений сначала отвечает только автоматика; участие человека не гарантировано.</p></article>
            <article className="team-card"><h3>Команда подрядчика</h3><dl><div><dt>Всего менеджеров</dt><dd>12</dd></div><div><dt>В смене в среднем</dt><dd>9,2</dd></div><div><dt>Попыток звонка на человека / день</dt><dd>96</dd></div><div><dt>Сообщений на человека / день</dt><dd>118</dd></div><div><dt>Телефон, включая гудки</dt><dd>128 мин</dd></div><div><dt>Зафиксированная активность</dt><dd>6,2 ч</dd></div></dl><p>Зафиксированная активность и полезные часы модели штата различаются. Напрямую сравнивать их нельзя.</p></article>
          </div>
        </section>

        <section className="section" aria-labelledby="funnel-title">
          <div className="section-heading"><div><div className="eyebrow">04 / 06 · Воронка</div><h2 id="funnel-title">Разные контакты.<br />Разные сценарии.</h2></div><div className="segmented" aria-label="Тип воронки"><button aria-pressed={funnel === 'warm'} onClick={() => setFunnel('warm')}>Тёплые</button><button aria-pressed={funnel === 'hot'} onClick={() => setFunnel('hot')}>Горячие</button></div></div>
          <p className="section-note">На каждые 100 {funnel === 'warm' ? 'тёплых контактов' : 'горячих заявок'}. Это две отдельные воронки; показатели не складываются. В августе соотношение потоков: одна горячая заявка на 9,8 тёплого контакта.</p>
          <div className="funnel" aria-live="polite">{funnels[funnel].map((value, i) => <div className="funnel-row" key={funnelLabels[i]}><div className="funnel-caption"><span><small>0{i + 1}</small>{funnelLabels[i]}</span><strong>{value}<small>из 100</small></strong></div><div className="funnel-track"><span style={{ width: `${value}%` }} /></div></div>)}</div>
        </section>

        <section className="section" aria-labelledby="staff-title">
          <div className="section-heading"><div><div className="eyebrow">05 / 06 · Калькулятор</div><h2 id="staff-title">Сколько людей нужно?</h2></div><p>48 полезных часов работы в день. Один менеджер даёт 7 полезных часов за смену.</p></div>
          <div className="calculator"><div className="scenario-controls">
            <label htmlFor="managers">Менеджеров в смене <strong>{managers}</strong></label><input id="managers" type="range" min="1" max="14" step="1" value={managers} onChange={e => setManagers(Number(e.target.value))} /><div className="range-labels"><span>1 человек</span><span>14 человек</span></div>
            <label className="reserve-label" htmlFor="reserve">Резерв к базовому штату <strong>{reserve}%</strong></label><input id="reserve" type="range" min="0" max="40" step="5" value={reserve} onChange={e => setReserve(Number(e.target.value))} /><p className="fine-print">Резерв {reserve}% выбран как допущение для отпусков и болезней. Пиковые запуски требуют отдельного плана смен.</p>
          </div><div className="scenario-result" aria-live="polite"><span className={`status ${model.status}`}>● {model.statusLabel}</span><div className="load-number">{fmt.format(model.hoursPerPerson)}<small>ч / человек</small></div><p>{fmt.format(model.utilization * 100)}% от полезной ёмкости смены</p><div className="capacity-track"><span style={{ width: `${Math.min(100, model.utilization * 100)}%` }} /></div><span className="capacity-note">{model.balance >= 0 ? `Запас ${fmt.format(model.balance)} ч / день` : `Не хватает ${fmt.format(-model.balance)} ч / день`}</span></div></div>
          <div className="staff-grid"><article><span>Минимум в смене</span><strong>{model.requiredPerShift}</strong><small>⌈48 ÷ 7⌉</small></article><article><span>Штат при 5/2</span><strong>{model.staffFiveDays}</strong><small>⌈7 × 7 ÷ 5⌉</small></article><article><span>Штат при 6/1</span><strong>{model.staffSixDays}</strong><small>⌈7 × 7 ÷ 6⌉</small></article><article className="staff-highlight"><span>5/2 с резервом {reserve}%</span><strong>{model.staffWithReserve}</strong><small>⌈10 × (1 + {reserve}%)⌉</small></article></div>
          <details className="assumptions"><summary>Допущения и границы расчёта</summary><ul>
            <li>Округляем людей в каждой смене вверх, затем считаем недельный штат. Восемь сотрудников при 6/1 дают 48 смен в неделю, а нужно 49, поэтому полный штат при 6/1 равен девяти.</li>
            <li>В условии одновременно упомянуты 6/1 и 5/2: показываем оба варианта, основным считаем запрошенный график 5/2.</li>
            <li>48 часов относятся к текущему потоку. Месячный переключатель не масштабирует трудозатраты: истории времени обработки нет.</li>
            <li>64% контактов вечером не означают 64% трудозатрат. Вечернее расписание нужно проверять отдельно.</li>
            <li>Резерв заложен как допущение модели: его размер в задании не установлен. Он не гарантирует покрытие пиков.</li>
          </ul></details>
        </section>

        <section className="section recommendation" id="recommendation" aria-labelledby="recommendation-title">
          <div className="eyebrow">06 / 06 · Рекомендация</div><h2 id="recommendation-title">Проверить свою команду.<br />Сохранить управляемость перехода.</h2>
          {!showRecommendation && <button className="primary" onClick={() => setShowRecommendation(true)} aria-expanded="false" aria-controls="recommendation-body">Показать рекомендацию ↗</button>}
          {showRecommendation && <div id="recommendation-body" className="recommendation-body"><p>Запустить пилот собственной команды с базовым покрытием {model.requiredPerShift} менеджеров в смене: {model.staffFiveDays} сотрудников при 5/2, или {model.staffWithReserve} с выбранным резервом {reserve}%. Обеспечить вечернее покрытие 18:30–22:30, а на двухдневные пики согласовать дополнительные смены или временную помощь подрядчика.</p><div className="next-steps"><article><span>01</span><h3>Разделить сценарии</h3><p>Приоритизировать горячие заявки и определить момент передачи от автоматики человеку.</p></article><article><span>02</span><h3>Измерить результат</h3><p>Сравнить время первого касания, долю быстрых ответов и полную оплату за 14 дней по сопоставимым группам.</p></article><article><span>03</span><h3>Решить по данным</h3><p>До полного перехода сравнить стоимость своей команды и подрядчика. Сейчас финансовая выгода не доказана.</p></article></div><button className="text-button" onClick={() => setShowRecommendation(false)} aria-expanded="true" aria-controls="recommendation-body">Свернуть рекомендацию ↑</button></div>}
        </section>
      </main>
      <footer><span className="wordmark">nova<span>skill</span></span><p>Учебный кейс · Июнь–август 2026<br />Вымышленные данные из условия. CRM, телефония и платформа курса.</p><a href="https://docs.google.com/document/d/16hpFsfGvCshvciyXi9YDTtH08Ld8LyjvkUxwPNRaM44/edit" target="_blank" rel="noreferrer">Исходное задание ↗</a></footer>
    </div>
  )
}

export default App
