/**
 * Used Car Loan Calculator - Logic & Interaction
 */

// --- State Object ---
const state = {
  carTitle: '',
  carPrice: 0,
  downMode: 'percent', // 'percent' | 'baht'
  downPercent: 15,
  downBaht: 0,
  loanMonths: 48,
  interestRate: 4.00,
  vatRate: 7.00,
  feeInsurance: 0,
  feeInsuranceType: 'cash', // 'cash' | 'loan'
  feeTransfer: 0,
  feeTransferType: 'cash',  // 'cash' | 'loan'
  customFees: [] // Array of { id, name, amount, type: 'cash'|'loan' }
};

let loanChart = null;

// --- Helper Functions ---
function formatNumber(num, decimals = 2) {
  if (isNaN(num) || num === null || num === undefined) return '0';
  return Number(num).toLocaleString('th-TH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatInteger(num) {
  return formatNumber(num, 0);
}

function parseFormattedNumber(val) {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const clean = val.toString().replace(/,/g, '').trim();
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

// Show Toast Notification
function showToast(message, isSuccess = true) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  const toastIcon = document.getElementById('toastIcon');

  if (!toast) return;

  toastMsg.textContent = message;
  if (isSuccess) {
    toastIcon.className = 'fa-solid fa-circle-check text-emerald-400 text-lg';
  } else {
    toastIcon.className = 'fa-solid fa-triangle-exclamation text-rose-400 text-lg';
  }

  toast.classList.remove('translate-y-20', 'opacity-0', 'pointer-events-none');
  toast.classList.add('translate-y-0', 'opacity-100');

  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('translate-y-20', 'opacity-0', 'pointer-events-none');
  }, 2500);
}

// --- Main Calculation Engine ---
function calculateLoan() {
  const carPrice = state.carPrice;
  let downBaht = 0;
  let downPercent = 0;

  if (state.downMode === 'percent') {
    downPercent = state.downPercent;
    downBaht = (carPrice * downPercent) / 100;
    state.downBaht = downBaht;
  } else {
    downBaht = state.downBaht;
    downPercent = carPrice > 0 ? (downBaht / carPrice) * 100 : 0;
    state.downPercent = downPercent;
  }

  // Fees Breakdown
  let feesInLoan = 0;
  let feesInCash = 0;

  // Insurance
  if (state.feeInsuranceType === 'loan') {
    feesInLoan += state.feeInsurance;
  } else {
    feesInCash += state.feeInsurance;
  }

  // Transfer fee
  if (state.feeTransferType === 'loan') {
    feesInLoan += state.feeTransfer;
  } else {
    feesInCash += state.feeTransfer;
  }

  // Custom fees
  state.customFees.forEach(fee => {
    if (fee.type === 'loan') {
      feesInLoan += fee.amount;
    } else {
      feesInCash += fee.amount;
    }
  });

  // 1. ยอดจัดไฟแนนซ์ (Loan Principal)
  const baseLoan = Math.max(0, carPrice - downBaht);
  const loanPrincipal = baseLoan + feesInLoan;

  // 2. ระยะเวลาและดอกเบี้ยรวม (Flat rate)
  const loanYears = state.loanMonths / 12;
  const totalInterest = loanPrincipal * (state.interestRate / 100) * loanYears;

  // 3. ยอดรวมก่อน VAT และค่างวดก่อน VAT
  const totalBeforeVat = loanPrincipal + totalInterest;
  const monthlyBeforeVat = state.loanMonths > 0 ? totalBeforeVat / state.loanMonths : 0;

  // 4. VAT 7%
  const vatPerMonth = monthlyBeforeVat * (state.vatRate / 100);
  const monthlyNet = monthlyBeforeVat + vatPerMonth;
  const totalVat = vatPerMonth * state.loanMonths;

  // 5. ยอดชำระรวมทั้งสิ้นตลอดสัญญา
  const totalRepayment = monthlyNet * state.loanMonths;

  // 6. รวมค่าใช้จ่ายวันรับรถ (จ่ายสด)
  const totalCashDay = downBaht + feesInCash;

  return {
    carTitle: state.carTitle || 'รถยนต์มือสอง',
    carPrice,
    downBaht,
    downPercent,
    feesInLoan,
    feesInCash,
    loanPrincipal,
    loanMonths: state.loanMonths,
    loanYears,
    interestRate: state.interestRate,
    totalInterest,
    vatRate: state.vatRate,
    vatPerMonth,
    totalVat,
    monthlyBeforeVat,
    monthlyNet,
    totalRepayment,
    totalCashDay,
    feeInsurance: state.feeInsurance,
    feeInsuranceType: state.feeInsuranceType,
    feeTransfer: state.feeTransfer,
    feeTransferType: state.feeTransferType
  };
}

// --- Update UI with Calculated Results ---
function updateUI() {
  const result = calculateLoan();

  // Down payment display
  document.getElementById('txtCalculatedDownBaht').textContent = formatInteger(result.downBaht);

  // Hero Card
  document.getElementById('resMonthlyPayment').textContent = formatInteger(Math.round(result.monthlyNet));
  document.getElementById('resMonthlyBeforeVat').textContent = formatNumber(result.monthlyBeforeVat, 2);
  document.getElementById('resVatRateLabel').textContent = result.vatRate;
  document.getElementById('resVatPerMonth').textContent = formatNumber(result.vatPerMonth, 2);

  // Cash on Delivery Day
  document.getElementById('resTotalCashDay').textContent = formatInteger(result.totalCashDay);
  document.getElementById('resBreakdownDown').textContent = formatInteger(result.downBaht);
  document.getElementById('resBreakdownInsCash').textContent = formatInteger(result.feeInsuranceType === 'cash' ? result.feeInsurance : 0);
  document.getElementById('resBreakdownFeeCash').textContent = formatInteger(result.feesInCash - (result.feeInsuranceType === 'cash' ? result.feeInsurance : 0));

  // Full Contract Summary
  document.getElementById('resCarPrice').textContent = formatInteger(result.carPrice);
  document.getElementById('resLoanPrincipal').textContent = formatInteger(result.loanPrincipal);
  document.getElementById('resYearsTerm').textContent = result.loanYears % 1 === 0 ? result.loanYears : result.loanYears.toFixed(1);
  document.getElementById('resTotalInterest').textContent = formatInteger(result.totalInterest);
  document.getElementById('resTotalVat').textContent = formatInteger(result.totalVat);
  document.getElementById('resTotalRepayment').textContent = formatInteger(result.totalRepayment);

  // Update Chart & Percentages
  updateChart(result);

  // Update Print Section
  updatePrintSection(result);
}

// --- Chart Initialization & Updates ---
function initChart() {
  const ctx = document.getElementById('loanChart');
  if (!ctx) return;

  loanChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['เงินต้น (ยอดจัด)', 'ดอกเบี้ยรวม', 'VAT รวม'],
      datasets: [{
        data: [100, 0, 0],
        backgroundColor: ['#2563eb', '#f59e0b', '#f43f5e'],
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = formatInteger(context.raw);
              return ` ${label}: ${value} บาท`;
            }
          }
        }
      },
      animation: {
        duration: 400
      }
    }
  });
}

function updateChart(result) {
  if (!loanChart) return;

  const principal = Math.max(0, result.loanPrincipal);
  const interest = Math.max(0, result.totalInterest);
  const vat = Math.max(0, result.totalVat);
  const total = principal + interest + vat;

  let pctPrincipal = 0;
  let pctInterest = 0;
  let pctVat = 0;

  if (total > 0) {
    pctPrincipal = Math.round((principal / total) * 100);
    pctInterest = Math.round((interest / total) * 100);
    pctVat = Math.max(0, 100 - pctPrincipal - pctInterest);
  }

  document.getElementById('chartPctPrincipal').textContent = `${pctPrincipal}%`;
  document.getElementById('chartPctInterest').textContent = `${pctInterest}%`;
  document.getElementById('chartPctVat').textContent = `${pctVat}%`;

  loanChart.data.datasets[0].data = total > 0 ? [principal, interest, vat] : [1, 0, 0];
  loanChart.update();
}

// --- Print Section Populate ---
function updatePrintSection(result) {
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const printDate = document.getElementById('printDate');
  if (printDate) printDate.textContent = dateFormatted;

  document.getElementById('printCarTitle').textContent = state.carTitle || 'รถยนต์มือสอง';
  document.getElementById('printCarPrice').textContent = formatInteger(result.carPrice);
  document.getElementById('printMonthly').textContent = formatInteger(Math.round(result.monthlyNet));
  document.getElementById('printTerm').textContent = `${result.loanMonths} งวด (${result.loanYears} ปี)`;
  document.getElementById('printRate').textContent = `${result.interestRate}%`;
  document.getElementById('printVat').textContent = `${result.vatRate}%`;

  // Cash Day Table
  document.getElementById('printDown').textContent = `${formatInteger(result.downBaht)} (${formatNumber(result.downPercent, 1)}%)`;
  document.getElementById('printInsCash').textContent = formatInteger(result.feeInsuranceType === 'cash' ? result.feeInsurance : 0);
  document.getElementById('printFeeCash').textContent = formatInteger(result.feesInCash - (result.feeInsuranceType === 'cash' ? result.feeInsurance : 0));
  document.getElementById('printTotalCash').textContent = formatInteger(result.totalCashDay);

  // Loan Breakdown Table
  document.getElementById('printLoan').textContent = formatInteger(result.loanPrincipal);
  document.getElementById('printInterest').textContent = formatInteger(result.totalInterest);
  document.getElementById('printVatTotal').textContent = formatInteger(result.totalVat);
  document.getElementById('printTotalRepay').textContent = formatInteger(result.totalRepayment);
}

// --- Copy to LINE Summary Formatter ---
function copyToLine() {
  const res = calculateLoan();
  if (res.carPrice <= 0) {
    showToast('กรุณากรอกราคารถยนต์ก่อนคัดลอก', false);
    return;
  }

  const text = `🚗 [สรุปการคำนวณค่างวดรถยนต์มือสอง]
📌 รุ่น/รายการ: ${state.carTitle || 'รถยนต์มือสอง'}
💰 ราคารถยนต์: ${formatInteger(res.carPrice)} บาท
-----------------------------
💵 เงินดาวน์: ${formatInteger(res.downBaht)} บาท (${formatNumber(res.downPercent, 1)}%)
🏦 ยอดจัดไฟแนนซ์: ${formatInteger(res.loanPrincipal)} บาท
⏱️ ระยะเวลาผ่อน: ${res.loanMonths} งวด (${res.loanYears} ปี)
📈 อัตราดอกเบี้ย: ${res.interestRate}% ต่อปี (Flat Rate)
🧾 VAT: ${res.vatRate}%

✨ ค่างวดสุทธิ: ${formatInteger(Math.round(res.monthlyNet))} บาท/เดือน (รวม VAT)
   (ค่างวดก่อน VAT: ${formatNumber(res.monthlyBeforeVat, 2)} บาท + VAT: ${formatNumber(res.vatPerMonth, 2)} บาท)

👉 รวมค่าใช้จ่ายวันรับรถ: ${formatInteger(res.totalCashDay)} บาท
   - เงินดาวน์: ${formatInteger(res.downBaht)} บาท
   - ประกัน/ค่าธรรมเนียมสด: ${formatInteger(res.feesInCash)} บาท
-----------------------------
📊 ยอดผ่อนรวมทั้งสิ้น: ${formatInteger(res.totalRepayment)} บาท
* หมายเหตุ: เงื่อนไขและค่างวดจริงขึ้นอยู่กับการอนุมัติของสถาบันการเงิน`;

  navigator.clipboard.writeText(text).then(() => {
    showToast('คัดลอกสรุปข้อความสำหรับส่ง LINE เรียบร้อย!');
  }).catch(err => {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('คัดลอกสรุปข้อความสำเร็จ!');
  });
}

// --- Add Custom Fee Row ---
let customFeeCount = 0;
function addCustomFeeRow(name = '', amount = 0, type = 'cash') {
  customFeeCount++;
  const id = `custom_fee_${customFeeCount}`;
  const item = { id, name: name || `ค่าใช้จ่าย ${customFeeCount}`, amount, type };
  state.customFees.push(item);

  const container = document.getElementById('dynamicFeesList');
  if (!container) return;

  const div = document.createElement('div');
  div.id = `fee_row_${id}`;
  div.className = 'p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 space-y-2.5 relative';
  div.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <input type="text" value="${item.name}" placeholder="ระบุชื่อค่าใช้จ่าย" class="fee-name-input text-sm font-medium text-slate-700 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 rounded">
      <div class="flex items-center gap-3 text-xs">
        <label class="flex items-center gap-1.5 cursor-pointer text-slate-600">
          <input type="radio" name="type_${id}" value="loan" ${type === 'loan' ? 'checked' : ''} class="text-blue-600 focus:ring-blue-500">
          <span>รวมในยอดจัด</span>
        </label>
        <label class="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium">
          <input type="radio" name="type_${id}" value="cash" ${type === 'cash' ? 'checked' : ''} class="text-blue-600 focus:ring-blue-500">
          <span>จ่ายสดวันรับรถ</span>
        </label>
        <button type="button" class="btn-remove-fee text-rose-500 hover:text-rose-700 ml-1 text-sm" title="ลบรายการ">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    </div>
    <div class="relative rounded-lg shadow-sm">
      <input type="text" inputmode="numeric" value="${amount > 0 ? formatInteger(amount) : ''}" placeholder="0" class="fee-custom-amount w-full pl-4 pr-12 py-2 bg-white border border-slate-200 rounded-lg text-base font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
      <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400 text-xs font-semibold">
        บาท
      </div>
    </div>
  `;

  // Attach event listeners for dynamic row
  const nameInput = div.querySelector('.fee-name-input');
  nameInput.addEventListener('input', (e) => {
    item.name = e.target.value;
  });

  const amountInput = div.querySelector('.fee-custom-amount');
  amountInput.addEventListener('input', (e) => {
    const rawVal = parseFormattedNumber(e.target.value);
    item.amount = rawVal;
    updateUI();
  });
  amountInput.addEventListener('blur', (e) => {
    const rawVal = parseFormattedNumber(e.target.value);
    e.target.value = rawVal > 0 ? formatInteger(rawVal) : '';
  });

  const radios = div.querySelectorAll(`input[name="type_${id}"]`);
  radios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      item.type = e.target.value;
      updateUI();
    });
  });

  const btnRemove = div.querySelector('.btn-remove-fee');
  btnRemove.addEventListener('click', () => {
    state.customFees = state.customFees.filter(f => f.id !== id);
    div.remove();
    updateUI();
  });

  container.appendChild(div);
  updateUI();
}

// --- Load Sample Data ---
function loadExampleData() {
  state.carTitle = 'Honda Civic 1.5 Turbo RS ปี 2021';
  document.getElementById('carTitle').value = state.carTitle;

  state.carPrice = 750000;
  document.getElementById('carPrice').value = formatInteger(750000);

  // Set 15% Down
  setDownPercent(15);

  // 48 Months Term
  setLoanTerm(48, 4);

  // Interest 3.89%
  state.interestRate = 3.89;
  document.getElementById('interestRate').value = '3.89';

  // VAT 7%
  state.vatRate = 7.00;
  document.getElementById('vatRate').value = '7.00';

  // Insurance 18,000 (Cash)
  state.feeInsurance = 18000;
  state.feeInsuranceType = 'cash';
  document.getElementById('feeInsurance').value = formatInteger(18000);
  const insCashRadio = document.querySelector('input[name="insurance_type"][value="cash"]');
  if (insCashRadio) insCashRadio.checked = true;

  // Transfer Fee 5,000 (Cash)
  state.feeTransfer = 5000;
  state.feeTransferType = 'cash';
  document.getElementById('feeTransfer').value = formatInteger(5000);
  const transCashRadio = document.querySelector('input[name="transfer_type"][value="cash"]');
  if (transCashRadio) transCashRadio.checked = true;

  // Clear custom fees
  document.getElementById('dynamicFeesList').innerHTML = '';
  state.customFees = [];

  updateUI();
  showToast('โหลดข้อมูลตัวอย่างเรียบร้อย!');
}

// --- Reset Form to Clean Slate ---
function resetForm() {
  state.carTitle = '';
  document.getElementById('carTitle').value = '';

  state.carPrice = 0;
  document.getElementById('carPrice').value = '';

  setDownPercent(0);

  setLoanTerm(48, 4);

  state.interestRate = 4.00;
  document.getElementById('interestRate').value = '4.00';

  state.vatRate = 7.00;
  document.getElementById('vatRate').value = '7.00';

  state.feeInsurance = 0;
  state.feeInsuranceType = 'cash';
  document.getElementById('feeInsurance').value = '';
  const insCashRadio = document.querySelector('input[name="insurance_type"][value="cash"]');
  if (insCashRadio) insCashRadio.checked = true;

  state.feeTransfer = 0;
  state.feeTransferType = 'cash';
  document.getElementById('feeTransfer').value = '';
  const transCashRadio = document.querySelector('input[name="transfer_type"][value="cash"]');
  if (transCashRadio) transCashRadio.checked = true;

  document.getElementById('dynamicFeesList').innerHTML = '';
  state.customFees = [];

  updateUI();
  showToast('ล้างข้อมูลเรียบร้อย');
}

// --- Set Down Payment Percent ---
function setDownPercent(percent) {
  state.downMode = 'percent';
  state.downPercent = percent;
  state.downBaht = (state.carPrice * percent) / 100;

  // UI Updates for down payment mode
  document.getElementById('btnDownModePercent').className = 'px-3 py-1.5 rounded-lg transition bg-white text-blue-600 shadow-sm font-semibold';
  document.getElementById('btnDownModeBaht').className = 'px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-slate-900';
  document.getElementById('lblDownValue').textContent = 'ระบุเงินดาวน์ (%)';
  document.getElementById('unitDownValue').textContent = '%';
  document.getElementById('downValue').value = percent;

  // Active quick button class
  document.querySelectorAll('.quick-btn').forEach(btn => {
    const p = parseFloat(btn.getAttribute('data-percent'));
    if (p === percent) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  updateUI();
}

// --- Set Loan Term ---
function setLoanTerm(months, years) {
  state.loanMonths = months;
  document.getElementById('loanMonths').value = months;
  document.getElementById('txtTermDisplay').textContent = `${months} งวด (${years} ปี)`;

  document.querySelectorAll('.term-btn').forEach(btn => {
    const m = parseInt(btn.getAttribute('data-months'), 10);
    if (m === months) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  updateUI();
}

// --- Initialize Event Listeners ---
function initEvents() {
  // Car Title
  const carTitleInput = document.getElementById('carTitle');
  carTitleInput.addEventListener('input', (e) => {
    state.carTitle = e.target.value;
  });

  // Car Price Input
  const carPriceInput = document.getElementById('carPrice');
  carPriceInput.addEventListener('input', (e) => {
    state.carPrice = parseFormattedNumber(e.target.value);
    updateUI();
  });
  carPriceInput.addEventListener('blur', (e) => {
    const val = parseFormattedNumber(e.target.value);
    e.target.value = val > 0 ? formatInteger(val) : '';
  });

  // Down Payment Mode Toggle
  const btnDownModePercent = document.getElementById('btnDownModePercent');
  const btnDownModeBaht = document.getElementById('btnDownModeBaht');
  const downValueInput = document.getElementById('downValue');

  btnDownModePercent.addEventListener('click', () => {
    state.downMode = 'percent';
    btnDownModePercent.className = 'px-3 py-1.5 rounded-lg transition bg-white text-blue-600 shadow-sm font-semibold';
    btnDownModeBaht.className = 'px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-slate-900';
    document.getElementById('lblDownValue').textContent = 'ระบุเงินดาวน์ (%)';
    document.getElementById('unitDownValue').textContent = '%';
    downValueInput.value = state.downPercent || 0;
    updateUI();
  });

  btnDownModeBaht.addEventListener('click', () => {
    state.downMode = 'baht';
    btnDownModeBaht.className = 'px-3 py-1.5 rounded-lg transition bg-white text-blue-600 shadow-sm font-semibold';
    btnDownModePercent.className = 'px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-slate-900';
    document.getElementById('lblDownValue').textContent = 'ระบุเงินดาวน์ (บาท)';
    document.getElementById('unitDownValue').textContent = 'บาท';
    downValueInput.value = state.downBaht > 0 ? Math.round(state.downBaht) : 0;
    
    // Clear active quick buttons
    document.querySelectorAll('.quick-btn').forEach(btn => btn.classList.remove('active'));
    updateUI();
  });

  // Down Payment Value Input
  downValueInput.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value) || 0;
    if (state.downMode === 'percent') {
      state.downPercent = Math.min(100, Math.max(0, val));
      state.downBaht = (state.carPrice * state.downPercent) / 100;
      
      // Update active state on quick buttons
      document.querySelectorAll('.quick-btn').forEach(btn => {
        const p = parseFloat(btn.getAttribute('data-percent'));
        if (p === state.downPercent) btn.classList.add('active');
        else btn.classList.remove('active');
      });
    } else {
      state.downBaht = Math.max(0, val);
      state.downPercent = state.carPrice > 0 ? (state.downBaht / state.carPrice) * 100 : 0;
      document.querySelectorAll('.quick-btn').forEach(btn => btn.classList.remove('active'));
    }
    updateUI();
  });

  // Quick Down Percent Buttons
  document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const percent = parseFloat(btn.getAttribute('data-percent'));
      setDownPercent(percent);
    });
  });

  // Term Buttons
  document.querySelectorAll('.term-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const months = parseInt(btn.getAttribute('data-months'), 10);
      const years = parseInt(btn.getAttribute('data-years'), 10);
      setLoanTerm(months, years);
    });
  });

  // Interest Rate
  const interestRateInput = document.getElementById('interestRate');
  interestRateInput.addEventListener('input', (e) => {
    state.interestRate = parseFloat(e.target.value) || 0;
    updateUI();
  });

  // VAT Rate
  const vatRateInput = document.getElementById('vatRate');
  vatRateInput.addEventListener('input', (e) => {
    state.vatRate = parseFloat(e.target.value) || 0;
    updateUI();
  });

  // Insurance Fee
  const feeInsuranceInput = document.getElementById('feeInsurance');
  feeInsuranceInput.addEventListener('input', (e) => {
    state.feeInsurance = parseFormattedNumber(e.target.value);
    updateUI();
  });
  feeInsuranceInput.addEventListener('blur', (e) => {
    const val = parseFormattedNumber(e.target.value);
    e.target.value = val > 0 ? formatInteger(val) : '';
  });

  document.querySelectorAll('input[name="insurance_type"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.feeInsuranceType = e.target.value;
      updateUI();
    });
  });

  // Transfer Fee
  const feeTransferInput = document.getElementById('feeTransfer');
  feeTransferInput.addEventListener('input', (e) => {
    state.feeTransfer = parseFormattedNumber(e.target.value);
    updateUI();
  });
  feeTransferInput.addEventListener('blur', (e) => {
    const val = parseFormattedNumber(e.target.value);
    e.target.value = val > 0 ? formatInteger(val) : '';
  });

  document.querySelectorAll('input[name="transfer_type"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.feeTransferType = e.target.value;
      updateUI();
    });
  });

  // Add Custom Fee Button
  document.getElementById('btnAddFee').addEventListener('click', () => {
    addCustomFeeRow();
  });

  // Action Buttons
  document.getElementById('btnExample').addEventListener('click', loadExampleData);
  document.getElementById('btnReset').addEventListener('click', resetForm);
  document.getElementById('btnCopyLine').addEventListener('click', copyToLine);
  document.getElementById('btnPrint').addEventListener('click', () => {
    window.print();
  });
}

// --- App Initialization on Page Load ---
document.addEventListener('DOMContentLoaded', () => {
  initChart();
  initEvents();
  // Pre-load with example data for immediate high satisfaction
  loadExampleData();
});
