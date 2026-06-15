import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Project, Task, Risk, Resource, Stakeholder, ProjectIssue, ChangeRequest, FinancialSnapshot } from '../types';
import { safeDate as globalSafeDate } from '../lib/utils';

const NAVY = '1E3A5F';
const TEAL = '0D9488';
const GOLD = 'F59E0B';
const WHITE = 'FFFFFF';
const LGREY = 'F8FAFC';
const RED_H = 'FEE2E2';
const GRN_H = 'D1FAE5';
const AMB_H = 'FEF3C7';
const ORG_H = 'FFEDD5';
const BLU_H = 'DBEAFE';
const BORDER_COLOR = 'CBD5E1';

export async function exportToExcel(
  project: Project,
  tasks: Task[],
  risks: Risk[],
  financials: FinancialSnapshot[],
  resources: Resource[],
  stakeholders: Stakeholder[],
  issues: ProjectIssue[],
  changeRequests: ChangeRequest[]
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Zenith Project Manager';
  
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: BORDER_COLOR } },
    left: { style: 'thin', color: { argb: BORDER_COLOR } },
    bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
    right: { style: 'thin', color: { argb: BORDER_COLOR } },
  };

  const safeToDate = (val: any) => {
    const d = globalSafeDate(val);
    return (d && !isNaN(d.getTime())) ? d : null;
  };

  // --- 1. COVER SHEET ---
  const cover = workbook.addWorksheet('COVER', { properties: { tabColor: { argb: NAVY } } });
  cover.views = [{ showGridLines: false }];
  
  cover.columns = [
    { key: 'A', width: 4 },
    { key: 'B', width: 22 },
    { key: 'C', width: 15 },
    { key: 'D', width: 15 },
    { key: 'E', width: 15 },
    { key: 'F', width: 15 },
    { key: 'G', width: 5 },
    { key: 'H', width: 22 },
    { key: 'I', width: 15 },
    { key: 'J', width: 15 },
    { key: 'K', width: 15 },
    { key: 'L', width: 15 },
  ];

  // Header Banner
  cover.mergeCells('A2:L2');
  const banner = cover.getCell('A2');
  banner.value = 'ZENITH PROJECT MANAGER';
  banner.font = { bold: true, size: 24, color: { argb: WHITE }, name: 'Arial' };
  banner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  banner.alignment = { horizontal: 'center', vertical: 'middle' };
  cover.getRow(2).height = 45;

  cover.mergeCells('A3:L3');
  const subBanner = cover.getCell('A3');
  subBanner.value = 'Enterprise Project Planning Workbook';
  subBanner.font = { bold: true, size: 11, color: { argb: WHITE }, name: 'Arial' };
  subBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
  subBanner.alignment = { horizontal: 'center', vertical: 'middle' };
  cover.getRow(3).height = 20;

  // Labels and yellow inputs
  const setupLabel = (r: number, c: number, label: string, val: any, range: string, fmt?: string) => {
    const lCell = cover.getCell(r, c);
    lCell.value = label;
    lCell.font = { bold: true, name: 'Arial', size: 10 };
    lCell.alignment = { horizontal: 'right' };
    
    cover.mergeCells(range);
    const valCell = cover.getCell(range.split(':')[0]);
    valCell.value = val;
    valCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
    valCell.border = thinBorder;
    valCell.font = { name: 'Arial', size: 10 };
    if (fmt) valCell.numFmt = fmt;
    return valCell;
  };

  setupLabel(5, 2, 'Project Name:', project.name, 'C5:F5');
  setupLabel(5, 8, 'Project ID:', project.id, 'I5:L5');
  setupLabel(6, 2, 'Project Manager:', project.managerName || '', 'C6:F6');
  setupLabel(6, 8, 'Department:', project.department || '', 'I6:L6');
  setupLabel(7, 2, 'Start Date:', safeToDate(project.startDate), 'C7:F7', 'yyyy-mm-dd');
  setupLabel(7, 8, 'End Date:', safeToDate(project.endDate), 'I7:L7', 'yyyy-mm-dd');
  setupLabel(8, 2, 'Budget ($):', project.budget || 0, 'C8:F8', '"$"#,##0');
  
  const statusCellCov = setupLabel(8, 8, 'Status:', project.status.toUpperCase(), 'I8:L8');
  statusCellCov.dataValidation = {
    type: 'list',
    allowBlank: true,
    formulae: ['"Active,On Hold,Completed,Cancelled"']
  };

  const phaseCellCov = setupLabel(9, 2, 'Lifecycle Phase:', (project.lifecyclePhase || '').toUpperCase(), 'C9:F9');
  phaseCellCov.dataValidation = {
    type: 'list',
    allowBlank: true,
    formulae: ['"Initiation,Planning,Execution,Closure"']
  };
  
  setupLabel(9, 8, 'Client/Sponsor:', project.clientSponsor || '', 'I9:L9');

  cover.mergeCells('A11:L11');
  const dHeader = cover.getCell('A11');
  dHeader.value = 'PROJECT DESCRIPTION / OBJECTIVES';
  dHeader.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
  dHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
  dHeader.alignment = { horizontal: 'center' };

  cover.mergeCells('A12:L13');
  const dBody = cover.getCell('A12');
  dBody.value = project.description;
  dBody.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
  dBody.alignment = { wrapText: true, vertical: 'top' };
  dBody.border = thinBorder;
  cover.getRow(12).height = 40;

  // KPI Cards on COVER
  const kpiSpecs = [
    { label: 'Total Tasks', formula: '=COUNTA(TASKS!B:B)-1' },
    { label: 'Tasks Complete', formula: '=COUNTIF(TASKS!I:I,"Done")' },
    { label: 'Open Risks', formula: '=COUNTIF(RISKS!G:G,"Identified")' },
    { label: 'Open Issues', formula: '=COUNTIF(ISSUES!D:D,"Open")+COUNTIF(ISSUES!D:D,"Investigating")' },
    { label: 'Avg Progress', formula: '=IFERROR(AVERAGEIF(TASKS!B:B,"<>",TASKS!H:H),0)', fmt: '0%' },
    { label: 'Overdue Tasks', formula: '=IFERROR(COUNTIFS(TASKS!F:F,"<"&TODAY(),TASKS!I:I,"<>Done",TASKS!F:F,"<>"),0)' }
  ];

  kpiSpecs.forEach((spec, i) => {
    const colIdx = 2 + (i * 2);
    if (colIdx > 12) return; // safety
    
    // Header
    cover.mergeCells(15, colIdx, 15, colIdx + 1);
    const h = cover.getCell(15, colIdx);
    h.value = spec.label.toUpperCase();
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    h.font = { color: { argb: WHITE }, bold: true, size: 8, name: 'Arial' };
    h.alignment = { horizontal: 'center' };

    // Value
    cover.mergeCells(16, colIdx, 16, colIdx + 1);
    const v = cover.getCell(16, colIdx);
    v.value = { formula: spec.formula, result: 0 };
    v.font = { size: 22, bold: true, color: { argb: TEAL }, name: 'Arial' };
    v.alignment = { horizontal: 'center' };
    if (spec.fmt) v.numFmt = spec.fmt;

    // Sub-label
    cover.mergeCells(17, colIdx, 17, colIdx + 1);
    const l = cover.getCell(17, colIdx);
    l.value = '■ LIVE METRIC';
    l.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
    l.font = { color: { argb: WHITE }, size: 7, name: 'Arial' };
    l.alignment = { horizontal: 'center' };
    
    cover.getRow(16).height = 35;
  });
  
  // --- 2. TASKS SHEET ---
  const tasksSheet = workbook.addWorksheet('TASKS', { properties: { tabColor: { argb: TEAL } }, pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  tasksSheet.columns = [
    { header: 'S.No', key: 'A', width: 6 },
    { header: 'Task Title', key: 'B', width: 36 },
    { header: 'WBS Ref', key: 'C', width: 9 },
    { header: 'Assigned To', key: 'D', width: 16 },
    { header: 'Start Date', key: 'E', width: 13 },
    { header: 'End Date', key: 'F', width: 13 },
    { header: 'Duration', key: 'G', width: 10 },
    { header: 'Progress%', key: 'H', width: 11 },
    { header: 'Status', key: 'I', width: 13 },
    { header: 'Priority', key: 'J', width: 11 },
    { header: 'Est.Cost', key: 'K', width: 13 },
    { header: 'Act.Cost', key: 'L', width: 13 },
    { header: 'Cost Var', key: 'M', width: 13 },
    { header: 'Milestone', key: 'N', width: 12 },
    { header: 'Notes', key: 'O', width: 30 },
  ];

  tasksSheet.getRow(1).height = 28;
  tasksSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder;
  });

  // Pre-fill 150 rows
  for (let i = 0; i < 150; i++) {
    const t = tasks[i];
    const rowIdx = i + 2;
    const rowData = [
      i + 1, // S.No
      t ? t.title : '',
      t ? t.sequenceNo : '',
      t ? t.assigneeId : '',
      t ? safeToDate(t.startDate) : null,
      t ? safeToDate(t.endDate) : null,
      { formula: `IF(OR(E${rowIdx}="",F${rowIdx}=""),"",F${rowIdx}-E${rowIdx})` },
      t ? (t.progress || 0) / 100 : 0,
      t ? (t.status === 'in_progress' ? 'In Progress' : t.status === 'done' ? 'Done' : t.status === 'blocked' ? 'Blocked' : t.status === 'review' ? 'Review' : 'To Do') : 'To Do',
      t ? (t.priority === 'critical' ? 'Critical' : t.priority === 'high' ? 'High' : t.priority === 'medium' ? 'Medium' : 'Low') : 'Medium',
      t ? t.estimatedCost : 0,
      t ? t.actualCost : 0,
      { formula: `IF(OR(K${rowIdx}="",L${rowIdx}=""),"",L${rowIdx}-K${rowIdx})` },
      t ? (t.isMilestone ? 'Yes' : 'No') : 'No',
      t ? t.description : ''
    ];

    const row = tasksSheet.addRow(rowData);
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if (rowIdx % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });

    row.getCell(5).numFmt = 'yyyy-mm-dd';
    row.getCell(6).numFmt = 'yyyy-mm-dd';
    row.getCell(7).numFmt = '0 "days"';
    row.getCell(8).numFmt = '0%';
    row.getCell(11).numFmt = '"$"#,##0.00';
    row.getCell(12).numFmt = '"$"#,##0.00';
    row.getCell(13).numFmt = '"$"#,##0.00';

    // Yellow inputs
    [2, 5, 6, 8, 11].forEach(col => {
      row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
    });

    // Dropdowns
    row.getCell(9).dataValidation = { type: 'list', allowBlank: true, formulae: ['"To Do,In Progress,Review,Done,Blocked"'] };
    row.getCell(10).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Low,Medium,High,Critical"'] };
    row.getCell(14).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] };
  }

  tasksSheet.views = [
    { state: 'frozen', xSplit: 1, ySplit: 1 }
  ];

  // Status Conditional Formatting
  tasksSheet.addConditionalFormatting({
    ref: 'I2:I151',
    rules: [
      { type: 'expression', priority: 1, formulae: ['I2="Done"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: GRN_H } } } },
      { type: 'expression', priority: 2, formulae: ['I2="In Progress"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: BLU_H } } } },
      { type: 'expression', priority: 3, formulae: ['I2="Blocked"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } },
      { type: 'expression', priority: 4, formulae: ['I2="Review"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: AMB_H } } } },
    ]
  });

  // Priority Conditional Formatting
  tasksSheet.addConditionalFormatting({
    ref: 'J2:J151',
    rules: [
      { type: 'expression', priority: 5, formulae: ['J2="Critical"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } },
      { type: 'expression', priority: 6, formulae: ['J2="High"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: ORG_H } } } },
      { type: 'expression', priority: 7, formulae: ['J2="Medium"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: AMB_H } } } },
      { type: 'expression', priority: 8, formulae: ['J2="Low"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: GRN_H } } } },
    ]
  });

  // Cost Var CF
  tasksSheet.addConditionalFormatting({
    ref: 'M2:M151',
    rules: [
      { type: 'cellIs', priority: 9, operator: 'greaterThan', formulae: ['0'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } },
      { type: 'cellIs', priority: 10, operator: 'lessThan', formulae: ['0'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: GRN_H } } } },
    ]
  });

  // Progress Data Bar
  tasksSheet.addConditionalFormatting({
    ref: 'H2:H151',
    rules: [{ type: 'dataBar', priority: 11, cfvo: [{type: 'min', value: 0}, {type: 'max', value: 1}], color: { argb: TEAL } } as any]
  });

  // Overdue Row Highlight
  tasksSheet.addConditionalFormatting({
    ref: 'A2:O151',
    rules: [
      { 
        type: 'expression', 
        priority: 12,
        formulae: ['AND($F2<>"",$F2<TODAY(),$I2<>"Done")'], 
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF1F2' } }, font: { color: { argb: '991B1B' } } } 
      }
    ]
  });

  // --- 3. GANTT SHEET ---
  const ganttSheet = workbook.addWorksheet('GANTT', { properties: { tabColor: { argb: '7C3AED' } }, pageSetup: { orientation: 'landscape' } });
  ganttSheet.columns = [
    { key: 'A', width: 6 }, // S.No
    { key: 'B', width: 30 }, // Title
    { key: 'C', width: 12 }, // Status
    { key: 'D', width: 12 }, // Start
    { key: 'E', width: 12 }, // End
  ];

  const gStart = safeToDate(project.startDate) || new Date();
  for(let d=0; d<90; d++) {
    const dt = new Date(gStart);
    dt.setDate(dt.getDate() + d);
    const colIdx = 6 + d;
    const c = ganttSheet.getCell(1, colIdx);
    c.value = dt;
    c.numFmt = 'd-mmm';
    c.font = { size: 7, color: { argb: WHITE }, name: 'Arial', bold: true };
    const isWE = dt.getDay() === 0 || dt.getDay() === 6;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isWE ? '475569' : TEAL } };
    c.alignment = { textRotation: 90, horizontal: 'center' };
    ganttSheet.getColumn(colIdx).width = 3.5;
  }

  for(let i=0; i<50; i++) {
    const t = tasks[i];
    const rIdx = i+2;
    ganttSheet.getCell(rIdx, 1).value = t ? t.sequenceNo : '';
    ganttSheet.getCell(rIdx, 2).value = t ? t.title : '';
    ganttSheet.getCell(rIdx, 3).value = t ? t.status : '';
    ganttSheet.getCell(rIdx, 4).value = t ? safeToDate(t.startDate) : null;
    ganttSheet.getCell(rIdx, 5).value = t ? safeToDate(t.endDate) : null;
    
    ganttSheet.getCell(rIdx, 4).numFmt = 'yyyy-mm-dd';
    ganttSheet.getCell(rIdx, 5).numFmt = 'yyyy-mm-dd';

    // Formulas for Gantt bars
    for(let d=0; d<90; d++) {
      const dt = new Date(gStart);
      dt.setDate(dt.getDate() + d);
      const colIdx = 6 + d;
      const cell = ganttSheet.getCell(rIdx, colIdx);
      // =IF(AND(D2<>"",E2<>"",DATEVALUE(TEXT(D2,"yyyy-mm-dd"))<=DATE(Y,M,D),DATEVALUE(TEXT(E2,"yyyy-mm-dd"))>=DATE(Y,M,D)),1,"")
      const Y = dt.getFullYear(), M = dt.getMonth()+1, D = dt.getDate();
      cell.value = { formula: `IF(AND($D${rIdx}<>"",$E${rIdx}<>"",$D${rIdx}<=DATE(${Y},${M},${D}),$E${rIdx}>=DATE(${Y},${M},${D})),1,"")` };
      cell.numFmt = ';;;';
    }
  }
  ganttSheet.views = [
    { state: 'frozen', xSplit: 5, ySplit: 1 }
  ];

  // Gantt Bar CF
  ganttSheet.addConditionalFormatting({
    ref: 'F2:CU51', // 90 columns from F (col 6) is CU (col 95)
    rules: [
      { 
        type: 'expression', 
        priority: 13,
        formulae: ['AND(F2=1,$C2="Done")'], 
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: '217346' } } } 
      },
      { 
        type: 'expression', 
        priority: 14,
        formulae: ['AND(F2=1,$C2="Blocked")'], 
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } 
      },
      { 
        type: 'expression', 
        priority: 15,
        formulae: ['F2=1'], 
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: TEAL } } } 
      },
    ]
  });

  // --- 4. WBS SHEET ---
  const wbsSheet = workbook.addWorksheet('WBS', { properties: { tabColor: { argb: '3B82F6' } } });
  wbsSheet.views = [{ showGridLines: false }];
  wbsSheet.columns = [
    { header: 'WBS Code', key: 'A', width: 12 },
    { header: 'Level', key: 'B', width: 8 },
    { header: 'Deliverable Name', key: 'C', width: 45 },
    { header: 'Owner/Responsible', key: 'D', width: 22 },
    { header: 'Start Date', key: 'E', width: 14 },
    { header: 'End Date', key: 'F', width: 14 },
    { header: 'Progress%', key: 'G', width: 12 },
    { header: 'Status', key: 'H', width: 15 },
    { header: 'Budget ($)', key: 'I', width: 15 },
  ];
  wbsSheet.getRow(1).height = 30;
  wbsSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder;
  });

  const sortedTasks = [...tasks].sort((a,b)=>(a.sequenceNo||'').localeCompare(b.sequenceNo||''));
  for(let i=0; i<100; i++) {
    const t = sortedTasks[i];
    const rIdx = i+2;
    const row = wbsSheet.addRow([
      t ? t.sequenceNo : '',
      { formula: `IF(A${rIdx}="","",LEN(A${rIdx})-LEN(SUBSTITUTE(A${rIdx},".",""))+1)` },
      t ? t.title : '',
      t ? t.assigneeId : '',
      t ? safeToDate(t.startDate) : null,
      t ? safeToDate(t.endDate) : null,
      t ? (t.progress || 0)/100 : 0,
      t ? (t.status === 'done' ? 'Done' : t.status === 'in_progress' ? 'In Progress' : 'To Do') : 'To Do',
      t ? t.estimatedCost : 0
    ]);
    
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if (rIdx % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });

    row.getCell(5).numFmt = 'yyyy-mm-dd';
    row.getCell(6).numFmt = 'yyyy-mm-dd';
    row.getCell(7).numFmt = '0%';
    row.getCell(9).numFmt = '"$"#,##0';

    // Yellow inputs
    [1,3,4,5,6,7,9].forEach(col => {
      row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
    });
    
    row.getCell(8).dataValidation = { type: 'list', allowBlank: true, formulae: ['"To Do,In Progress,Done,Blocked"'] };
  }
  
  wbsSheet.addConditionalFormatting({
    ref: 'G2:G101',
    rules: [{ type: 'dataBar', priority: 21, cfvo: [{type: 'min', value: 0}, {type: 'max', value: 1}], color: { argb: '3B82F6' } } as any]
  });

  // --- 5. RISKS SHEET ---
  const risksSheet = workbook.addWorksheet('RISKS', { properties: { tabColor: { argb: 'DC2626' } } });
  risksSheet.views = [{ showGridLines: false }];
  risksSheet.columns = [
    { header: 'Risk ID', key: 'A', width: 10 },
    { header: 'Description / Event', key: 'B', width: 40 },
    { header: 'Category', key: 'C', width: 18 },
    { header: 'Prob (1-5)', key: 'D', width: 12 },
    { header: 'Imp (1-5)', key: 'E', width: 12 },
    { header: 'Risk Score', key: 'F', width: 12 },
    { header: 'Status', key: 'G', width: 16 },
    { header: 'Risk Owner', key: 'H', width: 18 },
    { header: 'Mitigation Strategy', key: 'I', width: 45 },
    { header: 'Residual Level', key: 'J', width: 15 },
  ];
  risksSheet.getRow(1).height = 30;
  risksSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder;
  });

  for(let i=0; i<80; i++) {
    const r = risks[i];
    const rowIdx = i+2;
    const row = risksSheet.addRow([
      r ? `R${String(i+1).padStart(3, '0')}` : { formula: `IF(B${rowIdx}="","","R"&TEXT(ROW()-1,"000"))` },
      r ? r.title : '',
      r ? r.category : 'Technical',
      r ? r.probability : 3,
      r ? r.impact : 3,
      { formula: `IF(OR(D${rowIdx}="",E${rowIdx}=""),"",D${rowIdx}*E${rowIdx})` },
      r ? r.status : 'Identified',
      r ? r.ownerId : '',
      r ? r.mitigationPlan : '',
      ''
    ]);
    
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if (rowIdx % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });

    // Yellow inputs
    [2,3,4,5,7,8,9].forEach(col => {
      row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
    });

    row.getCell(3).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Technical,Budget,Schedule,Resource,External,Legal"'] };
    row.getCell(4).dataValidation = { type: 'whole', operator: 'between', showErrorMessage: true, formulae: [1, 5] };
    row.getCell(5).dataValidation = { type: 'whole', operator: 'between', showErrorMessage: true, formulae: [1, 5] };
    row.getCell(7).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Identified,Managed,Mitigated,Closed"'] };
    
    // Score CF
    risksSheet.addConditionalFormatting({
      ref: `F${rowIdx}`,
      rules: [
        { type: 'expression', priority: 16, formulae: [`F${rowIdx}>=15`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } },
        { type: 'expression', priority: 17, formulae: [`F${rowIdx}>=10`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: ORG_H } } } },
        { type: 'expression', priority: 18, formulae: [`F${rowIdx}>=5`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: AMB_H } } } },
      ]
    });
  }

  // --- 6. FINANCIALS SHEET ---
  const finSheet = workbook.addWorksheet('FINANCIALS', { properties: { tabColor: { argb: 'F59E0B' } } });
  finSheet.views = [{ showGridLines: false }];
  
  finSheet.mergeCells('A1:F1');
  const fTitle = finSheet.getCell('A1');
  fTitle.value = 'EVM PERFORMANCE TRACKER';
  fTitle.font = { bold: true, size: 16, color: { argb: WHITE } };
  fTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  fTitle.alignment = { horizontal: 'center' };

  finSheet.getCell('A3').value = 'Project BAC ($):';
  finSheet.getCell('A3').font = { bold: true };
  const bacCell = finSheet.getCell('B3');
  bacCell.value = { formula: 'COVER!C8' };
  bacCell.numFmt = '"$"#,##0';
  bacCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
  bacCell.border = thinBorder;

  finSheet.getRow(6).values = ['Date Period', 'Planned Value (PV)', 'Earned Value (EV)', 'Actual Cost (AC)', 'CPI', 'SPI'];
  finSheet.getRow(6).height = 25;
  finSheet.getRow(6).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
    c.alignment = { horizontal: 'center' };
    c.border = thinBorder;
  });

  for(let i=0; i<30; i++) {
    const f = financials[i];
    const rowIdx = i+7;
    const row = finSheet.addRow([
      f ? safeToDate(f.date) : null,
      f ? f.plannedValue : 0,
      f ? f.earnedValue : 0,
      f ? f.actualCost : 0,
      { formula: `IF(D${rowIdx}>0,C${rowIdx}/D${rowIdx},1)` },
      { formula: `IF(B${rowIdx}>0,C${rowIdx}/B${rowIdx},1)` },
    ]);
    row.eachCell((c, colNumber) => {
      c.border = thinBorder;
      if (colNumber === 1) c.numFmt = 'yyyy-mm-dd';
      else if (colNumber <= 4) c.numFmt = '"$"#,##0';
      else c.numFmt = '0.00';
      
      if (colNumber <= 4) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } };
    });
    
    // CPI/SPI Status Lights
    [5,6].forEach(col => {
      finSheet.addConditionalFormatting({
        ref: finSheet.getCell(rowIdx, col).address,
        rules: [
          { type: 'cellIs', priority: 19, operator: 'lessThan', formulae: ['0.9'], style: { font: { color: { argb: '991B1B' } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: RED_H } } } },
          { type: 'cellIs', priority: 20, operator: 'greaterThan', formulae: ['1.05'], style: { font: { color: { argb: '166534' } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: GRN_H } } } },
        ]
      });
    });
  }

  const mStart = 39;
  finSheet.mergeCells(mStart-1, 1, mStart-1, 2);
  const evmH = finSheet.getCell(mStart - 1, 1);
  evmH.value = 'EVM SUMMARY DASHBOARD';
  evmH.font = { bold: true, color: { argb: WHITE }, name: 'Arial' };
  evmH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  evmH.alignment = { horizontal: 'center' };

  const evmMetrics = [
    { l: 'Latest PV', f: 'IFERROR(INDEX(B7:B36,MATCH(2,1/(B7:B36<>""),1)),0)', fmt: '"$"#,##0' },
    { l: 'Latest EV', f: 'IFERROR(INDEX(D7:D36,MATCH(2,1/(D7:D36<>""),1)),0)', fmt: '"$"#,##0' },
    { l: 'Latest AC', f: 'IFERROR(INDEX(C7:C36,MATCH(2,1/(C7:C36<>""),1)),0)', fmt: '"$"#,##0' },
    { l: 'CPI', f: `IFERROR(B${mStart + 1}/B${mStart + 2},1)`, fmt: '0.00' },
    { l: 'SPI', f: `IFERROR(B${mStart + 1}/B${mStart},1)`, fmt: '0.00' },
    { l: 'CV', f: `B${mStart + 1}-B${mStart + 2}`, fmt: '"$"#,##0' },
    { l: 'SV', f: `B${mStart + 1}-B${mStart}`, fmt: '"$"#,##0' },
    { l: 'EAC', f: `IFERROR(B3/B${mStart + 3},B3)`, fmt: '"$"#,##0' },
    { l: 'ETC', f: `B${mStart + 7}-B${mStart + 2}`, fmt: '"$"#,##0' },
    { l: 'VAC', f: `B3-B${mStart + 7}`, fmt: '"$"#,##0' },
    { l: 'TCPI', f: `IFERROR((B3-B${mStart + 1})/(B3-B${mStart + 2}),1)`, fmt: '0.00' },
  ];

  evmMetrics.forEach((m, i) => {
    const rowIdx = mStart + i;
    finSheet.getCell(rowIdx, 1).value = m.l;
    finSheet.getCell(rowIdx, 1).font = { bold: true, color: { argb: NAVY } };
    const vCell = finSheet.getCell(rowIdx, 2);
    vCell.value = { formula: m.f, result: 0 };
    vCell.numFmt = m.fmt;
    vCell.border = thinBorder;
  });

  // --- 7. RESOURCES SHEET ---
  const resSheet = workbook.addWorksheet('RESOURCES', { properties: { tabColor: { argb: '3B82F6' } } });
  resSheet.columns = [
    { header: 'Resource Name', key: 'A', width: 25 },
    { header: 'Resource Type', key: 'B', width: 15 },
    { header: 'Project Role', key: 'C', width: 20 },
    { header: 'Std Rate ($)', key: 'D', width: 15 },
    { header: 'Availability', key: 'E', width: 15 },
    { header: 'Assigned Tasks', key: 'F', width: 15 },
  ];
  resSheet.getRow(1).height = 28;
  resSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.border = thinBorder;
    c.alignment = { horizontal: 'center' };
  });

  resources.forEach((r, idx) => {
    const rIdx = idx + 2;
    const row = resSheet.addRow([
      r.name, 
      r.type, 
      '', 
      r.costRate, 
      `${r.availability}%`, 
      { formula: `COUNTIF(TASKS!D:D, A${rIdx})` }
    ]);
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if (rIdx % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });
    // Editable spots
    [1,2,3,4].forEach(col => row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } });
    row.getCell(4).numFmt = '"$"#,##0';
  });

  // --- 8. STAKEHOLDERS ---
  const stSheet = workbook.addWorksheet('STAKEHOLDERS', { properties: { tabColor: { argb: 'EC4899' } } });
  stSheet.columns = [
    { header: 'Stakeholder Name', key: 'A', width: 25 },
    { header: 'Project Role', key: 'B', width: 20 },
    { header: 'Influence (H/M/L)', key: 'C', width: 15 },
    { header: 'Interest (H/M/L)', key: 'D', width: 15 },
    { header: 'Communication Plan', key: 'E', width: 45 },
  ];
  stSheet.getRow(1).height = 28;
  stSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.border = thinBorder;
  });

  stakeholders.forEach((s, idx) => {
    const row = stSheet.addRow([s.name, s.role, s.influence, s.interest, '']);
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if ((idx + 2) % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });
    [1,2,3,4,5].forEach(col => row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } });
    
    row.getCell(3).dataValidation = { type: 'list', allowBlank: true, formulae: ['"High,Medium,Low"'] };
    row.getCell(4).dataValidation = { type: 'list', allowBlank: true, formulae: ['"High,Medium,Low"'] };
  });

  // --- 9. ISSUES ---
  const issueSheet = workbook.addWorksheet('ISSUES', { properties: { tabColor: { argb: 'EA580C' } } });
  issueSheet.columns = [
    { header: 'Issue ID', width: 10 },
    { header: 'Title / Problem', width: 35 },
    { header: 'Category', width: 15 },
    { header: 'Status', width: 15 },
    { header: 'Severity', width: 12 },
    { header: 'Owner', width: 15 },
    { header: 'Reported Date', width: 14 },
    { header: 'Target Date', width: 14 },
  ];
  issueSheet.getRow(1).height = 28;
  issueSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.border = thinBorder;
  });

  issues.forEach((is, i) => {
    const row = issueSheet.addRow([
      `I${String(i+1).padStart(3,'0')}`, 
      is.title, 
      is.category, 
      is.status.toUpperCase(), 
      is.severity.toUpperCase(), 
      is.ownerId, 
      safeToDate(is.createdAt), 
      null
    ]);
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if ((i + 2) % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });
    [2,3,4,5,6,8].forEach(col => row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } });
    row.getCell(7).numFmt = 'yyyy-mm-dd';
    row.getCell(8).numFmt = 'yyyy-mm-dd';
    
    row.getCell(4).dataValidation = { type: 'list', allowBlank: true, formulae: ['"OPEN,INVESTIGATING,RESOLVED,CLOSED"'] };
    row.getCell(5).dataValidation = { type: 'list', allowBlank: true, formulae: ['"LOW,MEDIUM,HIGH,CRITICAL"'] };
  });

  // --- 10. CHANGE LOG ---
  const clSheet = workbook.addWorksheet('CHANGE_LOG', { properties: { tabColor: { argb: '64748B' } } });
  clSheet.columns = [
    { header: 'CR ID', width: 10 },
    { header: 'Title', width: 30 },
    { header: 'Reason for Change', width: 35 },
    { header: 'Impact Assessment', width: 35 },
    { header: 'Requested By', width: 18 },
    { header: 'Request Date', width: 14 },
    { header: 'Approval status', width: 15 },
  ];
  clSheet.getRow(1).height = 28;
  clSheet.getRow(1).eachCell(c => {
    c.font = { bold: true, color: { argb: WHITE }, name: 'Arial', size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.border = thinBorder;
  });

  changeRequests.forEach((cr, i) => {
    const row = clSheet.addRow([
      `CR${String(i+1).padStart(3,'0')}`, 
      cr.title, 
      cr.reason, 
      cr.impactAssessment, 
      cr.requestedBy, 
      null, 
      cr.status.toUpperCase()
    ]);
    row.eachCell(c => {
      c.border = thinBorder;
      c.font = { name: 'Arial', size: 10 };
      if ((i + 2) % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LGREY } };
    });
    [2,3,4,5,6,7].forEach(col => row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE7' } });
    row.getCell(6).numFmt = 'yyyy-mm-dd';
    row.getCell(7).dataValidation = { type: 'list', allowBlank: true, formulae: ['"PENDING,APPROVED,REJECTED,WITHDRAWN"'] };
  });

  // --- 11. DASHBOARD ---
  const dbSheet = workbook.addWorksheet('DASHBOARD', { properties: { tabColor: { argb: '16A34A' } }, pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 } });
  dbSheet.views = [{ showGridLines: false }];
  
  dbSheet.mergeCells('A2:M2');
  const dTitle = dbSheet.getCell('A2');
  dTitle.value = `PROJECT PERFORMANCE DASHBOARD: ${project.name}`;
  dTitle.font = { bold: true, size: 18, color: { argb: NAVY } };
  dTitle.alignment = { horizontal: 'center' };

  dbSheet.getCell('A3').value = { formula: '="Manager: "&COVER!C6&" | Date: "&TEXT(TODAY(),"yyyy-mm-dd")' };
  dbSheet.getCell('A3').font = { italic: true };
  dbSheet.getCell('A3').alignment = { horizontal: 'center' };
  dbSheet.mergeCells('A3:M3');

  const dbKpis = [
    { l: 'TOTAL TASKS', f: '=COUNTA(TASKS!B:B)-1', fmt: '0' },
    { l: '% COMPLETE', f: '=IFERROR(AVERAGEIF(TASKS!B:B,"<>",TASKS!H:H),0)', fmt: '0%' },
    { l: 'DONE', f: '=COUNTIF(TASKS!I:I,"Done")', fmt: '0' },
    { l: 'OVERDUE', f: '=COVER!L16', fmt: '0' },
    { l: 'BUDGET', f: '=COVER!C8', fmt: '"$"#,##0' },
    { l: 'CPI', f: '=FINANCIALS!B42', fmt: '0.00' },
    { l: 'SPI', f: '=FINANCIALS!B43', fmt: '0.00' },
  ];

  dbKpis.forEach((k, idx) => {
    const col = idx * 2 + 1;
    dbSheet.mergeCells(5, col, 5, col + 1);
    const h = dbSheet.getCell(5, col);
    h.value = k.l;
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    h.font = { color: { argb: WHITE }, bold: true, size: 10 };
    h.alignment = { horizontal: 'center' };

    dbSheet.mergeCells(6, col, 6, col + 1);
    const v = dbSheet.getCell(6, col);
    v.value = { formula: k.f, result: 0 };
    v.font = { size: 20, bold: true, color: { argb: TEAL } };
    v.alignment = { horizontal: 'center' };
    v.numFmt = k.fmt;
    v.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F0FDFA' } };
    v.border = thinBorder;
  });

  // Finalize and save
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `ZENITH_${project.name}_PRO_Workbook.xlsx`);
}

