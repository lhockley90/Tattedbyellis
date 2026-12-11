{
  const PLAN = 129, LOST = 15, WEEKS_PER_MONTH = 52 / 12;
  const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');

  const dots = document.getElementById('dots');
  dots.innerHTML = Array.from({ length: 20 }, (_, i) => `<i class="${i < 5 ? 'on' : ''}"></i>`).join('');

  const FIXES = [
    ['Enquiries wait in your DMs', 'Instant reply', 'Every enquiry gets an answer the moment it arrives.'],
    ['Back-and-forth to get the details', 'One enquiry form', 'Style, placement, size, budget and reference photos in one go.'],
    ['People go quiet after asking a price', 'Automatic follow-ups', 'A friendly nudge after 2 days, so they don\'t just disappear.'],
    ['Bookings with nothing holding them', 'Deposit when they pick a date', 'The slot is secured the moment they commit.'],
    ['No-shows and forgotten appointments', 'Automatic reminders', 'A reminder before the appointment, aftercare after it.'],
    ['Not knowing your numbers', 'Monthly report', 'Enquiries, bookings and deposits, so you can see what\'s working.']
  ];
  document.getElementById('rows').innerHTML = FIXES.map(([gap, fix, how]) => `
    <div class="row">
      <span class="gap">${gap}</span>
      <svg class="arr" viewBox="0 0 40 16"><path d="M2 8h34M30 2l6 6-6 6"/></svg>
      <span class="fix"><b>${fix}</b><span>${how}</span></span>
    </div>`).join('');

  const price = document.getElementById('price');
  const won = document.getElementById('won');
  const $ = id => document.getElementById(id);

  function calc() {
    const p = Math.max(0, +price.value || 0);
    const w = +won.value;
    const lostWeek = LOST * p;
    const gainMonth = w * p * WEEKS_PER_MONTH;
    $('wonv').textContent = w;
    $('wonv2').textContent = w;
    $('lostM').textContent = gbp(lostWeek * WEEKS_PER_MONTH) + ' a month';
    $('lostX').textContent = `${gbp(lostWeek)} a week · ${gbp(lostWeek * 52)} a year, at ${gbp(p)} a tattoo`;
    $('gainM').textContent = gbp(gainMonth);
    const top = Math.max(gainMonth, PLAN) || 1;
    $('barGain').style.width = (gainMonth / top * 100) + '%';
    $('barCost').style.width = (PLAN / top * 100) + '%';
    const x = gainMonth / PLAN;
    $('times').textContent = w === 0 || p === 0
      ? 'Move the slider to see what winning some back is worth.'
      : x >= 1
        ? `That's ${x >= 10 ? Math.round(x) : x.toFixed(1)} times the monthly plan.`
        : `That covers ${Math.round(x * 100)}% of the monthly plan.`;
  }
  price.addEventListener('input', calc);
  won.addEventListener('input', calc);
  calc();
}
