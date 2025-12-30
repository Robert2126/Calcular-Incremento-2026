
import { Component, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DecimalPipe, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface RankOption {
  label: string;
  value: number;
}

interface SalaryItem {
  label: string;
  v2025: number;
  v2026: number;
  diff: number;
  isDeduction: boolean;
  highlight?: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, CurrencyPipe],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  // --- Constants ---
  readonly ranks: RankOption[] = [
    { label: 'Patrullero', value: 2495459 },
    { label: 'Subintendente', value: 3129510 },
    { label: 'Intendente', value: 3983235 },
    { label: 'Intendente Jefe', value: 4196192 }
  ];

  readonly months = [
    { label: 'Enero', value: 0 }, { label: 'Febrero', value: 1 },
    { label: 'Marzo', value: 2 }, { label: 'Abril', value: 3 },
    { label: 'Mayo', value: 4 }, { label: 'Junio', value: 5 },
    { label: 'Julio', value: 6 }, { label: 'Agosto', value: 7 },
    { label: 'Septiembre', value: 8 }, { label: 'Octubre', value: 9 },
    { label: 'Noviembre', value: 10 }, { label: 'Diciembre', value: 11 }
  ];

  readonly assistanceOptions = [
    { label: '35% (Completa)', value: 0.35 },
    { label: '30% del 35% (Reducida)', value: 0.105 },
    { label: 'No Aplica', value: 0 }
  ];

  // --- Inputs / Signals ---
  selectedRankBase = signal<number>(2495459); // Default Patrullero
  yearsOfService = signal<number>(1);
  incremento2026 = signal<number>(6.5); // Default estimate
  selectedMonth = signal<number>(0); // January

  // Toggles & Extra Inputs
  checkOrdenPublico = signal<boolean>(false);
  checkCarabinero = signal<boolean>(false);
  checkPrimaVacaciones = signal<boolean>(false);
  checkPrimaNavidad = signal<boolean>(false);
  checkSubsidioFamiliar = signal<boolean>(true); // UI shows checking usually
  checkRetroactivo = signal<boolean>(false);
  
  subsidioFamiliarValue = signal<number>(0);
  assistanceBonusFactor = signal<number>(0); // Default No Apply

  // Deductions
  descBancos1 = signal<number>(0);
  descBancos2 = signal<number>(0);
  descEmbargos = signal<number>(0);

  // --- Computeds ---

  // Identify rank label for UI
  currentRankLabel = computed(() => {
    const val = this.selectedRankBase();
    return this.ranks.find(r => r.value === val)?.label || 'Desconocido';
  });

  // Base 2026
  base2026 = computed(() => {
    return this.selectedRankBase() * (1 + (this.incremento2026() / 100));
  });

  // Percentages Logic
  private pctAlimentacion = computed(() => {
    const base = this.selectedRankBase();
    // Logic from original code
    if (base === 2495459) return 0.0375; // Patrullero
    if (base === 4196192) return 0.0223; // Intendente Jefe
    return 0.03; // Others
  });

  private pctRetorno = computed(() => this.yearsOfService() / 100);

  // Computed Calculation of Full Table
  calculatedData = computed(() => {
    const b25 = this.selectedRankBase();
    const b26 = this.base2026();
    
    // Percentages
    const pAlim = this.pctAlimentacion();
    const pRetorno = this.pctRetorno();
    const pNivel = 0.20;
    const pSegVidaDev = 0.01;
    const pCarabinero = 0.05;
    const pOrdenPublico = 0.15;
    
    // Helpers
    const calcDev = (base: number) => {
      let total = base;
      total += base * pAlim;
      total += base * pSegVidaDev;
      total += base * pNivel;
      total += base * pRetorno;
      total += base * this.assistanceBonusFactor();
      
      if (this.checkOrdenPublico()) total += base * pOrdenPublico;
      if (this.checkCarabinero()) total += base * pCarabinero;
      
      total += this.subsidioFamiliarValue();
      return total;
    };

    const calcDed = (base: number) => {
        let total = 0;
        // Deductions
        total += base * 0.05; // Caja Retiro
        total += base * 0.04; // Sanidad
        total += base * 0.001; // DIBIE
        total += base * 0.01; // Seg Vida Ded
        return total;
    };

    // Complex Vacation Premium Calc
    const calcPrimaVac = (base: number) => {
        const vRetorno = base * pRetorno;
        const vAlim = base * pAlim;
        const baseServicio = base + vRetorno + vAlim;
        const vPrimaServicio = baseServicio * 0.5;
        // Base Vacaciones = Basic + Retorno + Alim + (PrimaServicio/12)
        const baseVac = base + vRetorno + vAlim + (vPrimaServicio / 12);
        return baseVac * 0.5;
    };

    const items: SalaryItem[] = [];

    // 1. Basic
    items.push(this.createItem('Asignación Básica', b25, b26));

    // 2. Food
    items.push(this.createItem(`Subsidio Alimentación (${(pAlim*100).toFixed(2)}%)`, b25 * pAlim, b26 * pAlim));

    // 3. Life Insurance Bonus
    items.push(this.createItem('Bonif. Seguro Vida (1%)', b25 * pSegVidaDev, b26 * pSegVidaDev));

    // 4. Executive Level
    items.push(this.createItem('Prima Nivel Ejecutivo (20%)', b25 * pNivel, b26 * pNivel));

    // 5. Return Premium
    items.push(this.createItem(`Prima Retorno Exp. (${(pRetorno*100).toFixed(0)}%)`, b25 * pRetorno, b26 * pRetorno));

    // 6. Assistance
    if (this.assistanceBonusFactor() > 0) {
        items.push(this.createItem('Bonif. Asistencia', b25 * this.assistanceBonusFactor(), b26 * this.assistanceBonusFactor(), false, true));
    }

    // 7. Family Subsidy
    if (this.subsidioFamiliarValue() > 0) {
        items.push(this.createItem('Subsidio Familiar', this.subsidioFamiliarValue(), this.subsidioFamiliarValue(), false, true));
    }

    // 8. Orden Publico
    if (this.checkOrdenPublico()) {
        items.push(this.createItem('Prima Orden Público (15%)', b25 * pOrdenPublico, b26 * pOrdenPublico));
    }

    // 9. Carabinero
    if (this.checkCarabinero()) {
        items.push(this.createItem('Prima Carabinero (5%)', b25 * pCarabinero, b26 * pCarabinero));
    }

    // 10. Vacation Premium
    if (this.checkPrimaVacaciones()) {
        items.push(this.createItem('Prima Vacaciones (Prop.)', calcPrimaVac(b25), calcPrimaVac(b26), false, true));
    }

    // 11. Christmas
    // Auto check if december
    const isDec = this.selectedMonth() === 11;
    if (this.checkPrimaNavidad() || isDec) {
        items.push(this.createItem('Prima Navidad (100%)', b25, b26, false, true));
    }

    // Retroactive
    if (this.checkRetroactivo() && this.selectedMonth() > 0) {
        const diffMonthlyDev = calcDev(b26) - calcDev(b25);
        // Retroactive is only the difference * number of past months
        // Logic: 2025 column = 0, 2026 column = total retro
        const retroVal = diffMonthlyDev * this.selectedMonth();
        items.push({
            label: `Retroactivo (Ene - ${this.months[this.selectedMonth()-1].label})`,
            v2025: 0,
            v2026: retroVal,
            diff: retroVal,
            isDeduction: false,
            highlight: true
        });
    }

    // --- Deductions ---
    
    // Standard Law Deductions
    items.push(this.createItem('Caja Sueldos Retiro (5%)', b25 * 0.05, b26 * 0.05, true));
    items.push(this.createItem('Sanidad Policía (4%)', b25 * 0.04, b26 * 0.04, true));
    items.push(this.createItem('Aux. Mutuo DIBIE (0.1%)', b25 * 0.001, b26 * 0.001, true));
    items.push(this.createItem('Seguro Vida (1%)', b25 * 0.01, b26 * 0.01, true));

    // Retroactive Health Adjustment (Deduction)
    if (this.checkRetroactivo() && this.selectedMonth() > 0) {
       const diffMonthlyDed = calcDed(b26) - calcDed(b25);
       const retroDed = diffMonthlyDed * this.selectedMonth();
       items.push({
           label: 'Ajuste Salud Retroactivo',
           v2025: 0,
           v2026: retroDed,
           diff: retroDed,
           isDeduction: true,
           highlight: true
       });
    }

    // Manual Deductions
    if (this.descBancos1() > 0) items.push(this.createItem('Desc. Bancos 1', this.descBancos1(), this.descBancos1(), true));
    if (this.descBancos2() > 0) items.push(this.createItem('Desc. Bancos 2', this.descBancos2(), this.descBancos2(), true));
    if (this.descEmbargos() > 0) items.push(this.createItem('Desc. Embargos', this.descEmbargos(), this.descEmbargos(), true));

    return items;
  });

  // Totals
  totals = computed(() => {
    const data = this.calculatedData();
    let net25 = 0;
    let net26 = 0;

    data.forEach(d => {
        if (d.isDeduction) {
            net25 -= d.v2025;
            net26 -= d.v2026;
        } else {
            net25 += d.v2025;
            net26 += d.v2026;
        }
    });

    return {
        net25,
        net26,
        diff: net26 - net25,
        percentDiff: net25 > 0 ? ((net26 - net25) / net25) * 100 : 0
    };
  });


  // Helper
  private createItem(label: string, v25: number, v26: number, isDeduction = false, highlight = false): SalaryItem {
    return {
        label,
        v2025: v25,
        v2026: v26,
        diff: v26 - v25,
        isDeduction,
        highlight
    };
  }

  // --- Actions ---
  reset() {
      this.selectedRankBase.set(2495459);
      this.yearsOfService.set(1);
      this.incremento2026.set(6.5);
      this.selectedMonth.set(0);
      this.checkOrdenPublico.set(false);
      this.checkCarabinero.set(false);
      this.checkPrimaVacaciones.set(false);
      this.checkPrimaNavidad.set(false);
      this.subsidioFamiliarValue.set(0);
      this.assistanceBonusFactor.set(0);
      this.descBancos1.set(0);
      this.descBancos2.set(0);
      this.descEmbargos.set(0);
      this.checkRetroactivo.set(false);
  }

  // Event handlers to update signals from templates inputs
  updateRank(val: string) { this.selectedRankBase.set(Number(val)); }
  updateYears(val: string) { this.yearsOfService.set(Number(val)); }
  updateInc(val: string) { this.incremento2026.set(Number(val)); }
  updateMonth(val: string) { this.selectedMonth.set(Number(val)); }
  updateAsistencia(val: string) { this.assistanceBonusFactor.set(Number(val)); }
  
  // Toggles
  toggleOrdenPublico(e: Event) { this.checkOrdenPublico.set((e.target as HTMLInputElement).checked); }
  toggleCarabinero(e: Event) { this.checkCarabinero.set((e.target as HTMLInputElement).checked); }
  toggleVacaciones(e: Event) { this.checkPrimaVacaciones.set((e.target as HTMLInputElement).checked); }
  toggleNavidad(e: Event) { this.checkPrimaNavidad.set((e.target as HTMLInputElement).checked); }
  toggleRetro(e: Event) { this.checkRetroactivo.set((e.target as HTMLInputElement).checked); }

  updateSubsidio(val: string) { this.subsidioFamiliarValue.set(Number(val)); }
  updateDesc1(val: string) { this.descBancos1.set(Number(val)); }
  updateDesc2(val: string) { this.descBancos2.set(Number(val)); }
  updateEmbargos(val: string) { this.descEmbargos.set(Number(val)); }

  // Helpers for view
  getDiffSign(val: number): string { return val > 0 ? '+' : ''; }
}
