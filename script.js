document.addEventListener('DOMContentLoaded', () => {

    const circuitTypeRadios = document.querySelectorAll('input[name="circuitType"]');
    const standardCircuitConfig = document.getElementById('standard-circuit-config');
    const comboCircuitConfig = document.getElementById('combo-circuit-config');
    
    const generatorCountInput = document.getElementById('generatorCount');
    const resistorCountInput = document.getElementById('resistorCount');
    const seriesResistorCountInput = document.getElementById('seriesResistorCount');
    const paraleloResistorCountInput = document.getElementById('paraleloResistorCount');
    
    const executeButton = document.getElementById('execute-btn');

    function createGeneratorFields() {
        const count = generatorCountInput.value;
        const container = document.getElementById('generator-inputs-container');
        container.innerHTML = ''; 

        if (count > 0) {
            const titleLabel = document.createElement('label');
            titleLabel.textContent = 'Tensão (V) de cada gerador:';
            container.appendChild(titleLabel);
        }

        for (let i = 1; i <= count; i++) {
            const div = document.createElement('div');
            const label = document.createElement('label');
            label.textContent = `> Gerador ${i}:`;
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'generator-voltage-input'; 
            input.min = '0';
            input.step = 'any';
            input.placeholder = 'Volts';
            div.appendChild(label);
            div.appendChild(input);
            container.appendChild(div);
        }
    }

    function createStandardResistorFields() {
        createFieldset(resistorCountInput.value, '#standard-resistors-container', 'Resistor');
    }

    function createComboSeriesFields() {
        createFieldset(seriesResistorCountInput.value, '#series-resistors-container', 'Resistor Série');
    }

    function createComboparaleloFields() {
        createFieldset(paraleloResistorCountInput.value, '#paralelo-resistors-container', 'Resistor Paralelo');
    }

    function createFieldset(count, containerSelector, labelPrefix) {
        const container = document.querySelector(containerSelector);
        container.innerHTML = '';

        for (let i = 1; i <= count; i++) {
            const div = document.createElement('div');
            const label = document.createElement('label');
            label.textContent = `> ${labelPrefix} ${i}:`;
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'resistor-ohm-input';
            input.min = '0.01';
            input.step = 'any';
            input.placeholder = 'Ohms';
            div.appendChild(label);
            div.appendChild(input);
            container.appendChild(div);
        }
    }

    function toggleCircuitView() {
        const selectedType = document.querySelector('input[name="circuitType"]:checked').value;
        if (selectedType === 'mixed') {
            standardCircuitConfig.classList.add('hidden-section');
            comboCircuitConfig.classList.remove('hidden-section');
            createComboSeriesFields();
            createComboparaleloFields();
        } else {
            comboCircuitConfig.classList.add('hidden-section');
            standardCircuitConfig.classList.remove('hidden-section');
            createStandardResistorFields();
        }
    }

    function runCalculation() {
        const output = document.getElementById('output-terminal');
        output.innerHTML = '';
        
        const getOhmValues = (containerSelector) => {
            const values = [];
            const inputs = document.querySelectorAll(`${containerSelector} .resistor-ohm-input`);
            for (let input of inputs) {
                if (input.value === '' || parseFloat(input.value) <= 0) {
                    throw new Error("ERRO: Todos os resistores devem ter valores positivos.");
                }
                values.push(parseFloat(input.value));
            }
            return values;
        };
        
        const getVoltageValues = () => {
            const values = [];
            const inputs = document.querySelectorAll('.generator-voltage-input');
            for (let input of inputs) {
                if (input.value === '' || parseFloat(input.value) < 0) {
                    throw new Error("ERRO: Tensão inválida para um ou mais geradores.");
                }
                values.push(parseFloat(input.value));
            }
            return values;
        };

        try {
            const circuitType = document.querySelector('input[name="circuitType"]:checked').value;
            const generatorVoltages = getVoltageValues();
            const totalSystemVoltage = generatorVoltages.reduce((sum, v) => sum + v, 0);

            if (isNaN(totalSystemVoltage)) {
                 output.innerHTML = '<p class="output-error">Falha na leitura dos geradores. Verifique os valores.</p>';
                 return;
            }

            let finalEquivalentResistance = 0;
            let totalSystemCurrent = 0;
            let outputHTML = '';
            
            if (circuitType === 'series' || circuitType === 'paralelo') {
                const resistorOhmValues = getOhmValues('#standard-circuit-config');
                if (circuitType === 'series') {
                    finalEquivalentResistance = resistorOhmValues.reduce((sum, r) => sum + r, 0);
                } else {
                    finalEquivalentResistance = 1 / resistorOhmValues.reduce((sum, r) => sum + (1 / r), 0);
                }
                totalSystemCurrent = totalSystemVoltage / finalEquivalentResistance;
                outputHTML = formatSummaryOutput(totalSystemVoltage, finalEquivalentResistance, totalSystemCurrent);
                outputHTML += formatComponentAnalysis(circuitType, resistorOhmValues, totalSystemCurrent, totalSystemVoltage);

            } else if (circuitType === 'mixed') {
                const seriesOhmValues = getOhmValues('#series-resistors-container');
                const paraleloOhmValues = getOhmValues('#paralelo-resistors-container');

                const rSeriesBlock = seriesOhmValues.reduce((sum, r) => sum + r, 0);
                const rparaleloBlock = 1 / paraleloOhmValues.reduce((sum, r) => sum + (1 / r), 0);
                
                finalEquivalentResistance = rSeriesBlock + rparaleloBlock;
                totalSystemCurrent = totalSystemVoltage / finalEquivalentResistance;
                outputHTML = formatSummaryOutput(totalSystemVoltage, finalEquivalentResistance, totalSystemCurrent);
                
                const voltageOnparaleloBlock = totalSystemCurrent * rparaleloBlock;
                outputHTML += formatComponentAnalysis('series', seriesOhmValues, totalSystemCurrent, totalSystemVoltage, "Resistor Série");
                outputHTML += formatComponentAnalysis('paralelo', paraleloOhmValues, totalSystemCurrent, voltageOnparaleloBlock, "Resistor Paralelo");
            }
            output.innerHTML = outputHTML;

        } catch (error) {
            output.innerHTML = `<p class="output-error">${error.message}</p>`;
        }
    }

    function formatSummaryOutput(voltage, resistance, current) {
        const totalPower = voltage * current;
        let html = '<h2>[ Relatório do Sistema ]</h2>';
        html += `<div class="output-block">`;
        html += `<div class="output-line"><strong>Tensão Total:</strong> ${voltage.toFixed(3)} V</div>`;
        html += `<div class="output-line"><strong>Resistência Eq.:</strong> ${resistance.toFixed(3)} Ω</div>`;
        html += `<div class="output-line"><strong>Corrente Total:</strong> ${current.toFixed(3)} A`;
        if (current > 10) {
            html += ` <span class="output-warning">(ALERTA: Corrente acima de 10 A!)</span>`;
        }
        html += `</div>`;
        html += `<div class="output-line"><strong>Potência Total:</strong> ${totalPower.toFixed(3)} W</div>`;
        html += `</div>`;
        return html;
    }

    function formatComponentAnalysis(type, values, totalCurrent, voltage, prefix = "Resistor") {
        let html = `<h2>[ Análise de Componentes: ${type.toUpperCase()} ]</h2>`;
        html += `<div class="output-block">`;
        values.forEach((resistor, index) => {
            let vOnResistor, iInResistor, power;
            if (type === 'series') {
                iInResistor = totalCurrent;
                vOnResistor = iInResistor * resistor;
            } else { // paralelo
                vOnResistor = voltage;
                iInResistor = vOnResistor / resistor;
            }
            power = vOnResistor * iInResistor;
            html += `<p><strong>${prefix} ${index + 1} (${resistor} Ω):</strong></p>`;
            html += `<div class="output-line" style="padding-left: 15px;">- Tensão: ${vOnResistor.toFixed(3)} V</div>`;
            html += `<div class="output-line" style="padding-left: 15px;">- Corrente: ${iInResistor.toFixed(3)} A</div>`;
            html += `<div class="output-line" style="padding-left: 15px;">- Potência: ${power.toFixed(3)} W</div>`;
        });
        html += `</div>`;
        return html;
    }

    circuitTypeRadios.forEach(radio => radio.addEventListener('change', toggleCircuitView));
    generatorCountInput.addEventListener('input', createGeneratorFields);
    resistorCountInput.addEventListener('input', createStandardResistorFields);
    seriesResistorCountInput.addEventListener('input', createComboSeriesFields);
    paraleloResistorCountInput.addEventListener('input', createComboparaleloFields);
    executeButton.addEventListener('click', runCalculation);

    toggleCircuitView();
    createGeneratorFields();
});