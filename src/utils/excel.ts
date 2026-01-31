import * as XLSX from 'xlsx';

export const classifyAbsence = (days: number) => {
    if (days >= 21) return "غياب 21 يوم فأكثر";
    if (days >= 20) return "غياب 20 يوم";
    if (days >= 15) return "غياب 15 يوم";
    if (days >= 10) return "غياب 10 أيام";
    if (days >= 5) return "غياب 5 أيام";
    if (days >= 3) return "غياب 3 أيام";
    return "أقل من 3 أيام";
};

// Arabic header Keywords
// We use simple includes, but we will normalize text first to handle newlines/spacing
const NAME_KEYWORDS = ["اسم الطالب", "الاسم الرباعي", "الاسم"];
const UNEXCUSED_KEYWORDS = ["غياب بدون عذر", "مجموع الغياب بدون عذر", "بدون عذر", "عدد أيام الغياب بدون عذر"];
const EXCUSED_KEYWORDS = ["غياب بعذر", "مجموع الغياب بعذر", "بعذر"];
const NID_KEYWORDS = ["رقم الهوية", "السجل المدني", "رقم السجل", "الهوية", "Ident"];

const normalizeText = (text: any): string => {
    if (text === undefined || text === null) return '';
    return String(text).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
};

export const parseExcelFile = async (file: File): Promise<any[]> => {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: 'array' });
    let allStudents: any[] = [];
    let sheetsFound = 0;

    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
        if (json.length === 0) return;

        // Find Header Row
        let headerRowIndex = -1;
        let nameColIdx = -1;
        let unexcusedColIdx = -1;
        let excusedColIdx = -1;
        let nidColIdx = -1;

        // Search more rows just in case
        for (let i = 0; i < Math.min(json.length, 50); i++) {
            const row = json[i];
            if (!row || !Array.isArray(row)) continue;

            // Temporary indices for this row
            let currentRowNameIdx = -1;
            let currentRowUnexcusedIdx = -1;
            let currentRowExcusedIdx = -1;
            let currentRowNidIdx = -1;

            row.forEach((cell: any, colIdx: number) => {
                const cellText = normalizeText(cell);
                if (!cellText) return;

                if (currentRowNameIdx === -1 && NAME_KEYWORDS.some(k => cellText.includes(k))) {
                    currentRowNameIdx = colIdx;
                }
                if (currentRowUnexcusedIdx === -1 && UNEXCUSED_KEYWORDS.some(k => cellText.includes(k))) {
                    currentRowUnexcusedIdx = colIdx;
                }
                if (currentRowExcusedIdx === -1 && EXCUSED_KEYWORDS.some(k => cellText.includes(k))) {
                    currentRowExcusedIdx = colIdx;
                }
                if (currentRowNidIdx === -1 && NID_KEYWORDS.some(k => cellText.includes(k))) {
                    currentRowNidIdx = colIdx;
                }
            });

            // We need at least Name and Unexcused to be valid
            if (currentRowNameIdx !== -1 && currentRowUnexcusedIdx !== -1) {
                headerRowIndex = i;
                nameColIdx = currentRowNameIdx;
                unexcusedColIdx = currentRowUnexcusedIdx;
                excusedColIdx = currentRowExcusedIdx;
                nidColIdx = currentRowNidIdx;
                break;
            }
        }

        if (headerRowIndex !== -1) {
            sheetsFound++;
            // Process Data Rows
            for (let i = headerRowIndex + 1; i < json.length; i++) {
                const row = json[i];
                if (!row || !row[nameColIdx]) continue; // Skip empty names

                const nameRaw = row[nameColIdx];
                const name = normalizeText(nameRaw);
                if (name.length < 3) continue; // Skip too short names (probably junk)

                const unexcusedRaw = row[unexcusedColIdx];
                const unexcused = typeof unexcusedRaw === 'number' ? unexcusedRaw : parseInt(unexcusedRaw) || 0;

                let excused = 0;
                if (excusedColIdx !== -1) {
                    const excusedRaw = row[excusedColIdx];
                    excused = typeof excusedRaw === 'number' ? excusedRaw : parseInt(excusedRaw) || 0;
                }

                let nid = '';
                if (nidColIdx !== -1) {
                    nid = normalizeText(row[nidColIdx]);
                }

                allStudents.push({
                    name,
                    unexcused,
                    excused,
                    category: classifyAbsence(unexcused),
                    sheet: sheetName,
                    nid
                });
            }
        }
    });

    if (allStudents.length === 0) {
        if (sheetsFound === 0) {
            throw new Error("لم يتم العثور على الأعمدة المطلوبة (اسم الطالب، مجموع الغياب بدون عذر) في أي ورقة. تأكد من تطابق عناوين الأعمدة.");
        } else {
            throw new Error("تم العثور على الأعمدة ولكن لم يتم استخراج أي بيانات طلاب. تأكد من وجود بيانات أسفل العناوين.");
        }
    }

    return allStudents;
};
