import React, { useState, useEffect } from 'react';
import { Upload, Search, FileX, Printer, FileText, ChevronDown, LogOut, CreditCard, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './utils/api';
import { parseExcelFile } from './utils/excel';
import { useAuth } from './context/AuthContext';


// --- Print Components ---

const PrintReport = ({ students, title }: { students: any[], title: string }) => {
  return (
    <div className="print-content dir-rtl" dir="rtl">
      <div className="text-center mb-4 border-b-2 border-black pb-2">
        <h1 className="text-2xl font-bold mb-2">تقرير حالات الغياب - {title}</h1>
        <p>تاريخ التقرير: {new Date().toLocaleDateString('ar-SA')}</p>
      </div>

      <table className="w-full border-collapse border border-black text-sm">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-black p-2 w-[50px]">م</th>
            <th className="border border-black p-2">اسم الطالب</th>
            <th className="border border-black p-2 w-[100px]">بدون عذر</th>
            <th className="border border-black p-2 w-[100px]">بعذر</th>
            <th className="border border-black p-2 w-[150px]">التصنيف</th>
            <th className="border border-black p-2 w-[150px]">الصف/الشيت</th>
            <th className="border border-black p-2 w-[150px]">توقيع/ملاحظات</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s, i) => (
            <tr key={i}>
              <td className="border border-black p-2 text-center">{i + 1}</td>
              <td className="border border-black p-2 font-bold">{s.name}</td>
              <td className="border border-black p-2 text-center">{s.unexcused}</td>
              <td className="border border-black p-2 text-center">{s.excused}</td>
              <td className="border border-black p-2 text-center">{s.category}</td>
              <td className="border border-black p-2 text-center">{s.sheet_name || s.sheet}</td>
              <td className="border border-black p-2"></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4">
        <p>إجمالي الطلاب: {students.length}</p>
      </div>
    </div>
  );
};

const IndividualNotices = ({ students }: { students: any[] }) => {
  const getTemplate = (category: string) => {
    if (category.includes('21')) return { title: 'قرار طي قيد (فصل)', type: 'critical' };
    if (category.includes('20')) return { title: 'إنذار نهائي باحتمالية الحرمان', type: 'warning' };
    if (category.includes('15')) return { title: 'إنذار ثالث بالغياب', type: 'warning' };
    if (category.includes('10')) return { title: 'إنذار ثاني بالغياب', type: 'warning' };
    if (category.includes('5')) return { title: 'إنذار أول بالغياب', type: 'warning' };
    if (category.includes('3')) return { title: 'إشعار غياب', type: 'notice' };
    return { title: 'إشعار غياب عام', type: 'notice' };
  };

  return (
    <div className="print-content dir-rtl" dir="rtl">
      {students.map((student, index) => {
        const { title } = getTemplate(student.category);
        return (
          <div key={index} className="page-break flex flex-col h-full">
            {/* Header */}
            <div className="flex justify-between items-start mb-6 border-b-2 border-black pb-2">
              <div className="text-center w-1/3 text-sm">
                <p className="font-bold">المملكة العربية السعودية</p>
                <p className="font-bold">وزارة التعليم</p>
                <p>المدرسة: ..............................</p>
              </div>
              <div className="text-center w-1/3 pt-2">
                <h2 className="text-xl font-extrabold border-2 border-black py-1 px-4 rounded-lg shadow-sm inline-block bg-gray-50">
                  {title}
                </h2>
              </div>
              <div className="text-center w-1/3 text-left pl-4 text-sm">
                <p>التاريخ: {new Date().toLocaleDateString('ar-SA')}</p>
                <p>الرقم: ..............................</p>
              </div>
            </div>

            {/* Body */}
            <div className="flex-grow text-lg leading-relaxed px-4">
              <p className="mb-4">
                المكرم ولي أمر الطالب: <span className="font-bold mx-2 border-b border-dotted border-black px-2">{student.name}</span> المحترم
              </p>
              <div className="mb-4 text-justify">
                <p className="mb-2">
                  السلام عليكم ورحمة الله وبركاته،،،
                </p>
                <p className="mb-2">
                  نفيدكم بأن ابنكم قد تجاوز غيابه ( <span className="font-bold text-red-600">{student.unexcused}</span> ) أيام من دون عذر مقبول. وحيث أن هذا الغياب يؤثر سلبًا على مستواه الدراسي وتحصيله العلمي، ويخالف قواعد السلوك والمواظبة.
                </p>

                {/* Specific dynamic text based on severity could go here */}
                {student.category.includes('21') && (
                  <p className="mt-2 font-bold text-red-600 border p-2 border-red-500 rounded text-sm">
                    نظراً لتجاوز الحد المسموح به، فإنه قد صدر قرار بطي قيد الطالب (فصل) ويجب مراجعة المدرسة فوراً.
                  </p>
                )}
              </div>

              <div className="my-4 p-4 border-2 border-dashed border-gray-400 bg-gray-50 rounded-xl text-base">
                <p className="font-bold underline mb-2">ملخص الغياب:</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex justify-between border-b pb-1">
                    <span>الغياب بدون عذر:</span>
                    <span className="font-bold">{student.unexcused} أيام</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span>الغياب بعذر:</span>
                    <span className="font-bold">{student.excused} أيام</span>
                  </div>
                  <div className="flex justify-between border-b pb-1 col-span-2">
                    <span>تصنيف الحالة:</span>
                    <span className="font-bold">{student.category}</span>
                  </div>
                </div>
              </div>

              <p className="text-center mt-6 mb-2 font-bold text-base">
                نأمل منكم التعاون مع المدرسة ومتابعة انتظام ابنكم حرصاً على مستقبله.
              </p>
            </div>

            {/* Footer */}
            <div className="mt-auto pt-4 flex justify-between items-end px-8 pb-8 text-sm">
              <div className="text-center">
                <p className="font-bold mb-2">الموجه الطلابي</p>
                <p className="text-gray-400">.............................</p>
              </div>
              <div className="text-center">
                <p className="font-bold mb-2">ختم المدرسة</p>
                <div className="w-20 h-20 border-2 border-gray-300 rounded-full mx-auto"></div>
              </div>
              <div className="text-center">
                <p className="font-bold mb-2">مدير المدرسة</p>
                <p className="text-gray-400">.............................</p>
              </div>
            </div>

            {/* Receipt Slip */}
            <div className="border-t-2 border-dashed border-black pt-2 text-sm break-inside-avoid">
              <div className="flex justify-between items-center bg-gray-100 p-1 mb-1">
                <span className="font-bold">قسيمة استلام (تعاد للمدرسة)</span>
                <span>{title}</span>
              </div>
              <p className="mb-1">
                أقر أنا ولي أمر الطالب / <span className="font-bold">{student.name}</span>
                <br />
                بأنني استلمت ({title}) الخاص بابني وتعهدت بمتابعة انتظامه.
              </p>
              <div className="mt-2 flex justify-between pl-8">
                <span>الاسم: ..............................</span>
                <span>التوقيع: ..............................</span>
                <span>التاريخ: ...../...../.......... هـ</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};


// --- Main App ---

function App() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const { logout, user } = useAuth();

  // Printing State
  const [printMode, setPrintMode] = useState<'none' | 'list' | 'individual' | 'single'>('none');
  const [selectedStudent, setSelectedStudent] = useState<any>(null); // For single student print

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = await api.getStudents();
      setStudents(data);
    } catch (e) {
      // setError("فشل تحميل البيانات أو لا يوجد اتصال");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    try {
      const data = await parseExcelFile(file);
      await api.syncStudents(data);
      fetchData();
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleDeleteAll = async () => {
    if (window.confirm("هل أنت متأكد من حذف جميع بيانات الطلاب؟ لا يمكن التراجع عن هذا الإجراء.")) {
      try {
        await api.deleteAllStudents();
        fetchData();
      } catch (err: any) {
        setError(err.message || "فشل الحذف");
      }
    }
  };

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.includes(filter);

    // Exact Category / Range Filter
    if (categoryFilter === 'All') return matchesSearch;

    const days = s.unexcused || 0;

    if (categoryFilter === 'Attention') return matchesSearch && days >= 3;
    if (categoryFilter === '21') return matchesSearch && days >= 21;
    if (categoryFilter === '20') return matchesSearch && days === 20;
    if (categoryFilter === '15') return matchesSearch && days >= 15 && days < 20;
    if (categoryFilter === '10') return matchesSearch && days >= 10 && days < 15;
    if (categoryFilter === '5') return matchesSearch && days >= 5 && days < 10;
    if (categoryFilter === '3') return matchesSearch && days >= 3 && days < 5;

    // Fallback for string match (if any old logic remains or standard match)
    return matchesSearch && s.category === categoryFilter;
  });

  const triggerPrint = (mode: 'list' | 'individual' | 'single', student?: any) => {
    if (mode === 'single' && student) {
      setSelectedStudent(student);
    } else {
      setSelectedStudent(null);
    }
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  // Grace Period Logic (7 Days)
  const isExpired = user?.subscription_expiry && new Date(user.subscription_expiry) < new Date();
  const gracePeriodEnds = user?.subscription_expiry
    ? new Date(new Date(user.subscription_expiry).getTime() + 7 * 24 * 60 * 60 * 1000)
    : new Date();

  const isLocked = isExpired && new Date() > gracePeriodEnds;
  const daysLeftInGrace = isExpired && !isLocked
    ? Math.ceil((gracePeriodEnds.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  // Clear print mode when switching views/filters
  useEffect(() => {
    setPrintMode('none');
  }, [filter, categoryFilter]);

  return (
    <>
      <div className="no-print min-h-screen bg-slate-900 text-slate-100 font-sans p-8 dir-rtl" dir="rtl">
        <header className="mb-10 flex justify-between items-center bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-md">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent mb-1">
              نظام تحليل الغياب
            </h1>
            <p className="text-slate-400 text-sm">مرحباً بك: {user?.username}</p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://secure.paytabs.sa/payment/link/97387/1824189"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-emerald-700/50 hover:bg-emerald-600/50 rounded-lg text-emerald-300 transition text-sm font-bold border border-emerald-500/30"
            >
              <CreditCard size={16} />
              الاشتراك
            </a>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-red-300 transition text-sm font-bold"
            >
              <LogOut size={16} />
              خروج
            </button>
          </div>
        </header>

        {isLocked && (
          <div className="fixed inset-0 z-50 bg-slate-900/95 flex flex-col items-center justify-center text-center p-8 backdrop-blur-sm">
            <FileX className="w-24 h-24 text-red-500 mb-6" />
            <h2 className="text-4xl font-bold text-white mb-4">انتهت فترة الاشتراك</h2>
            <p className="text-xl text-slate-300 mb-8 max-w-2xl">
              لقد تجاوزت فترة السماح (7 أيام). يرجى تجديد الاشتراك لاستعادة الوصول الكامل إلى جميع الميزات وإدارة ملفات الطلاب.
            </p>
            <div className="flex gap-4">
              <Link
                to="/subscription"
                className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xl shadow-lg hover:shadow-emerald-500/20 transition transform hover:-translate-y-1 flex items-center gap-3"
              >
                <CreditCard />
                تجديد الاشتراك الآن
              </Link>
              <button
                onClick={logout}
                className="px-8 py-4 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl font-bold text-xl transition flex items-center gap-3"
              >
                <LogOut />
                تسجيل خروج
              </button>
            </div>
          </div>
        )}

        {isExpired && !isLocked && (
          <div className="max-w-6xl mx-auto mb-6 p-4 bg-orange-900/50 border border-orange-500 rounded-lg flex items-center justify-between text-orange-200">
            <div className="flex items-center gap-3">
              <AlertCircle className="shrink-0" />
              <div>
                <p className="font-bold">تنبيه: اشتراكك منتهي</p>
                <p className="text-sm">أمامك {daysLeftInGrace} أيام لتجديد الاشتراك قبل إيقاف الخدمات.</p>
              </div>
            </div>
            <a href="https://secure.paytabs.sa/payment/link/97387/1824189" target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-orange-700 hover:bg-orange-600 rounded text-white text-sm font-bold">
              تجديد الآن
            </a>
          </div>
        )}

        {error && (
          <div className="max-w-xl mx-auto mb-6 p-4 bg-red-900/50 border border-red-500 rounded-lg flex items-center gap-3 text-red-200">
            <FileX className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Filters & Actions */}
        {students.length > 0 && (
          <div className="max-w-6xl mx-auto bg-slate-800 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center mb-8 border border-slate-700 shadow-lg">
            <div className="relative flex-1 w-full">
              <Search className="absolute right-3 top-3 text-slate-500 w-5 h-5" />
              <input
                type="text"
                placeholder="بحث عن طالب..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pr-10 pl-4 focus:ring-2 focus:ring-emerald-500 outline-none"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            </div>

            <div className="relative">
              <select
                className="appearance-none bg-slate-900 border border-slate-700 rounded-lg py-2 pr-10 pl-8 outline-none focus:ring-2 focus:ring-emerald-500 w-full md:w-64 cursor-pointer"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="All">عرض الكل</option>
                <option value="Attention">غياب مؤثر (3 أيام فأكثر)</option>
                <option value="21">فصل نهائي (21+)</option>
                <option value="20">إنذار نهائي (20)</option>
                <option value="15">إنذار ثالث (15)</option>
                <option value="10">إنذار ثاني (10)</option>
                <option value="5">إنذار أول (5)</option>
                <option value="3">إشعار (3)</option>
              </select>
              <ChevronDown className="absolute left-3 top-3 text-slate-500 w-4 h-4 pointer-events-none" />
            </div>

            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => triggerPrint('list')}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition shadow"
                title="طباعة القائمة الحالية"
              >
                <Printer size={18} />
                <span className="text-sm font-bold">طباعة كشف</span>
              </button>
              <button
                onClick={() => triggerPrint('individual')}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition shadow"
                title="طباعة خطابات للطلاب في القائمة الحالية"
              >
                <FileText size={18} />
                <span className="text-sm font-bold">طباعة خطابات</span>
              </button>
              <button
                onClick={handleDeleteAll}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition shadow"
                title="حذف جميع البيانات"
              >
                <FileX size={18} />
                <span className="text-sm font-bold">حذف الكل</span>
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 cursor-pointer bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg transition shadow w-full md:w-auto">
              <Upload className="w-4 h-4" />
              <span className="text-sm font-bold">ملف جديد</span>
              <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleFileUpload} />
            </label>
          </div>
        )}

        {/* Empty State / Loading */}
        {!students.length && !loading && (
          <div className="max-w-xl mx-auto mt-20">
            <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-slate-700 border-dashed rounded-2xl cursor-pointer bg-slate-800/50 hover:bg-slate-800 transition group">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-12 h-12 mb-4 text-emerald-500 group-hover:scale-110 transition" />
                <p className="mb-2 text-lg text-slate-300">ارفع ملف الإكسل هنا</p>
                <p className="text-sm text-slate-500">.xlsx, .xls</p>
              </div>
              <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleFileUpload} />
            </label>
          </div>
        )}

        {loading && (
          <div className="flex justify-center mt-20">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Dashboard Grid */}
        {students.length > 0 && (
          <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
            {/* Simple Stats Helper */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                <p className="text-slate-400 text-xs mb-1">العدد المعروض</p>
                <p className="text-2xl font-bold text-white">{filteredStudents.length}</p>
              </div>
              {/* Can add more specialized stats here if needed */}
            </div>

            {/* Table */}
            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-right" dir="rtl">
                  <thead className="bg-slate-900/50 text-slate-400">
                    <tr>
                      <th className="p-4">اسم الطالب</th>
                      <th className="p-4">غياب (بدون)</th>
                      <th className="p-4">غياب (بعذر)</th>
                      <th className="p-4">التصنيف</th>
                      <th className="p-4">اجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {filteredStudents.map((s, i) => (
                      <tr key={i} className="hover:bg-slate-700/50 transition">
                        <td className="p-4 font-medium text-white">{s.name}</td>
                        <td className="p-4 text-red-400 font-bold">{s.unexcused}</td>
                        <td className="p-4 text-emerald-400">{s.excused}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-bold border ${s.category.includes('21') ? 'bg-red-900/30 text-red-200 border-red-800' :
                            s.category.includes('20') ? 'bg-orange-900/30 text-orange-200 border-orange-800' :
                              s.category.includes('15') ? 'bg-yellow-900/30 text-yellow-200 border-yellow-800' :
                                s.category.includes('10') ? 'bg-yellow-900/20 text-yellow-100 border-yellow-700' :
                                  s.category.includes('3') ? 'bg-blue-900/30 text-blue-200 border-blue-800' :
                                    'bg-slate-700 text-slate-300 border-slate-600'
                            }`}>
                            {s.category}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => triggerPrint('single', s)}
                            className="text-blue-400 hover:text-blue-300 transition hover:bg-slate-700 p-2 rounded"
                            title="طباعة خطاب للطالب"
                          >
                            <Printer size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hidden Print Areas */}
      <div className="only-print">
        {printMode === 'list' && (
          <PrintReport
            students={filteredStudents}
            title={categoryFilter === 'All' ? 'جميع الطلاب' : categoryFilter}
          />
        )}
        {printMode === 'individual' && (
          <IndividualNotices students={filteredStudents} />
        )}
        {printMode === 'single' && selectedStudent && (
          <IndividualNotices students={[selectedStudent]} />
        )}
      </div>
    </>
  );
}

export default App;
