import * as fz from 'zigbee-herdsman-converters/converters/fromZigbee';
import * as exposes from 'zigbee-herdsman-converters/lib/exposes';
import * as lumi from 'zigbee-herdsman-converters/lib/lumi';
import * as m from 'zigbee-herdsman-converters/lib/modernExtend';

const e = exposes.presets;
const ea = exposes.access;

const lumiGasDensityWithReset = {
    ...lumi.fromZigbee.lumi_gas_density,
    convert: (model, msg, publish, options, meta) => {
        const result = lumi.fromZigbee.lumi_gas_density.convert(model, msg, publish, options, meta);
        const threshold = typeof options?.gas_reset_threshold === 'number' ? options.gas_reset_threshold : 0;
        if (result && typeof result.gas_density === 'number' && result.gas_density <= threshold) {
            result.gas = false;
        }
        return result;
    },
};

const tzResetGas = {
    key: ['reset_gas'],
    convertSet: async (entity, key, value, meta) => {
        return {state: {gas: false}};
    },
};

export default {
    zigbeeModel: ['lumi.sensor_natgas'],
    model: 'JTQJ-BF-01LM/BW',
    vendor: 'Xiaomi',
    whiteLabel: [{vendor: 'Xiaomi', model: 'YTC4019RT'}],
    description: 'Mijia Honeywell gas leak detector (auto & manual reset gas)',
    fromZigbee: [
        fz.ias_gas_alarm_1,
        lumi.fromZigbee.lumi_gas_sensitivity,
        lumiGasDensityWithReset,
    ],
    toZigbee: [
        lumi.toZigbee.lumi_sensitivity,
        lumi.toZigbee.lumi_selftest,
        tzResetGas,
    ],
    exposes: [
        e.gas(),
        e.tamper(),
        e.enum('sensitivity', ea.STATE_SET, ['low', 'medium', 'high']),
        e.numeric('gas_density', ea.STATE),
        e.enum('selftest', ea.SET, ['']),
        e.enum('reset_gas', ea.SET, ['reset']).withDescription('Сбросить статус тревоги газа в false'),
    ],
    options: [
        e.numeric('gas_reset_threshold', ea.SET)
            .withValueMin(0)
            .withValueMax(100)
            .withDescription('Порог gas_density, при достижении или ниже которого статус тревоги (gas) сбрасывается в false (по умолчанию: 0)'),
    ],
    extend: [
        lumi.modernExtend.addManuSpecificLumiCluster(),
        m.forceDeviceType({type: 'Router'}),
        m.forcePowerSource({powerSource: 'Mains (single phase)'}),
    ],
};