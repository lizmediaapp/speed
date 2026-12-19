// All values stay on the page. The guide and worked example also work without JS.
(() => {
  const panel = document.getElementById('room-comparison');
  if (!panel) return;
  const zh = document.documentElement.lang === 'zh-CN';
  const output = panel.querySelector('output');
  const format = new Intl.NumberFormat(zh ? 'zh-CN' : 'en', { maximumFractionDigits: 3 });
  const fields = [];
  for (const label of zh ? ['路由器旁', '另一个位置'] : ['Near the router', 'Second location']) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = label + ' (Mbps)';
    group.append(legend);
    for (let index = 1; index <= 3; index++) {
      const item = document.createElement('label');
      item.textContent = zh ? '第 ' + index + ' 次' : 'Test ' + index;
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.maxLength = 12;
      input.addEventListener('input', calculate);
      item.append(input);
      group.append(item);
      fields.push(input);
    }
    panel.querySelector('.room-fields').append(group);
  }

  function calculate() {
    const readings = fields.map(field => {
      const value = field.value.trim().replace(',', '.');
      const valid = /^\d+(?:\.\d{1,3})?$/.test(value);
      field.setAttribute('aria-invalid', String(value !== '' && !valid));
      return valid ? Number(value) : null;
    });
    if (readings.includes(null)) {
      output.textContent = panel.querySelector('[aria-invalid="true"]')
        ? (zh ? '请填写非负数，最多保留三位小数。' : 'Enter non-negative numbers with up to three decimal places.')
        : (zh ? '填满六个读数后，自动比较两组中位数。' : 'Enter all six results to compare the two medians.');
      return;
    }
    const median = values => values.sort((a, b) => a - b)[1];
    const base = median(readings.slice(0, 3));
    const room = median(readings.slice(3));
    const pair = format.format(base) + ' Mbps / ' + format.format(room) + ' Mbps';
    const summary = zh ? '路由器旁 / 另一位置的中位数为 ' + pair + '。' : 'Medians near the router and at the second location are ' + pair + '. ';
    if (!base) {
      output.textContent = summary + (zh ? '基准为零，无法计算比例，请在路由器旁复测。' : 'The baseline is zero. Retest near the router before comparing percentages.');
      return;
    }
    const percent = format.format(100 * room / base) + '%';
    output.textContent = summary + (zh ? '另一位置为基准的 ' + percent + '。回到路由器旁复测，看看基准是否稳定。'
      : 'The second location is at ' + percent + ' of the baseline. Return to the router and check that the baseline still holds.');
  }

  panel.querySelector('[data-reset]').addEventListener('click', () => {
    for (const field of fields) field.value = '';
    calculate();
    fields[0].focus();
  });
  calculate();
  panel.hidden = false;
})();
