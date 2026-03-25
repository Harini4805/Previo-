import re
import sys

def update_app():
    with open('src/App.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update imports for Lucide icons
    content = re.sub(
        r'import { AlertTriangle, User, History, Activity, Settings, Heart, Thermometer, Wind, Home, Download, Phone } from \'lucide-react\';',
        "import { AlertTriangle, User, History, Activity, Settings, Heart, Thermometer, Wind, Home, Download, Phone, ChevronDown, ChevronUp, Calendar, Search } from 'lucide-react';",
        content
    )

    # 2. Add New State Variables under threshold
    search_state_block = """  const [thresholds] = React.useState<Thresholds>(DEFAULT_THRESHOLDS);
  
  // Records Search Range and Expansion
  const [filterStartDate, setFilterStartDate] = React.useState('');
  const [filterEndDate, setFilterEndDate] = React.useState('');
  const [expandedDate, setExpandedDate] = React.useState<string | null>(null);"""
    content = content.replace("  const [thresholds] = React.useState<Thresholds>(DEFAULT_THRESHOLDS);", search_state_block)

    # 3. Add Grouping Logic Before Returns
    grouping_logic = """  const filteredRecords = records.filter(record => {
    if (filterStartDate && record.date < filterStartDate) return false;
    if (filterEndDate && record.date > filterEndDate) return false;
    return true;
  });

  const groupedRecords = filteredRecords.reduce((acc, record) => {
    if (!acc[record.date]) acc[record.date] = [];
    acc[record.date].push(record);
    return acc;
  }, {} as Record<string, HealthRecord[]>);

  const sortedDates = Object.keys(groupedRecords).sort((a, b) => 
    sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
  );

  return ("""
    content = content.replace("  return (", grouping_logic, 1)

    # 4. Update the LineChart data property from "records" to "filteredRecords" to also reflect the dates
    content = re.sub(r'<LineChart data=\{records\}>', '<LineChart data={filteredRecords.sort((a, b) => new Date(`${a.date} ${a.time}`).getTime() - new Date(`${b.date} ${b.time}`).getTime())}>', content)

    # 5. Overhaul the Records Map UI block
    old_records_ui = r'<div className="space-y-3">\s*\{sortedRecords\.map\(\(record\) => \(\s*<div key=\{record\.id\} className="bg-\[#1a1d23\] p-4 rounded-xl border border-white/5 space-y-3">.*?</div>\s*\)\)\}\s*</div>'
    
    new_records_ui = """              <div className="flex flex-col sm:flex-row gap-3 bg-[#1a1d23] p-4 rounded-xl border border-white/5 mb-6">
                <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                  <Calendar className="w-4 h-4 text-white/40" />
                  <input 
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="bg-transparent text-xs w-full text-white/60 focus:outline-none placeholder-white/20"
                    placeholder="Start Date"
                  />
                </div>
                <div className="flex items-center justify-center text-white/40 text-[10px] font-bold">TO</div>
                <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                  <Calendar className="w-4 h-4 text-white/40" />
                  <input 
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="bg-transparent text-xs w-full text-white/60 focus:outline-none placeholder-white/20"
                    placeholder="End Date"
                  />
                </div>
                {(filterStartDate || filterEndDate) && (
                  <button 
                    onClick={() => { setFilterStartDate(''); setFilterEndDate(''); }}
                    className="px-3 py-2 bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors text-xs font-bold uppercase tracking-widest rounded-lg"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {sortedDates.length === 0 ? (
                  <div className="p-8 text-center text-white/40 text-xs font-bold uppercase tracking-widest">
                    No records found in this range.
                  </div>
                ) : (
                  sortedDates.map((dateStr) => (
                    <div key={dateStr} className="bg-[#1a1d23] rounded-xl border border-white/5 overflow-hidden transition-all duration-300">
                      <button
                        onClick={() => setExpandedDate(expandedDate === dateStr ? null : dateStr)}
                        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <History className="w-4 h-4 text-white/40" />
                          <p className="text-sm font-bold tracking-wider">{dateStr}</p>
                          <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-white/60 font-medium">
                            {groupedRecords[dateStr].length} Entry(s)
                          </span>
                        </div>
                        {expandedDate === dateStr ? (
                          <ChevronUp className="w-5 h-5 text-white/40" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-white/40" />
                        )}
                      </button>

                      <AnimatePresence>
                        {expandedDate === dateStr && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-black/20"
                          >
                            <div className="p-4 space-y-3 border-t border-white/5">
                              {groupedRecords[dateStr]
                                .sort((a, b) => sortOrder === 'desc' ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time))
                                .map((record) => (
                                <div key={record.id} className="bg-[#1a1d23] p-3 rounded-lg border border-white/5 space-y-3">
                                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                    <p className="text-[10px] text-white/40 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">
                                      Time: {record.time}
                                    </p>
                                    <div className="text-right">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                                        Stable
                                      </span>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div className="text-center">
                                      <p className="text-[8px] text-white/40 uppercase mb-1">Heart (BPM)</p>
                                      <p className="text-sm font-mono font-bold text-red-400">{record.heartRate}</p>
                                    </div>
                                    <div className="text-center border-x border-white/5">
                                      <p className="text-[8px] text-white/40 uppercase mb-1">SpO2 (%)</p>
                                      <p className="text-sm font-mono font-bold text-blue-400">{record.spo2}</p>
                                    </div>
                                    <div className="text-center">
                                      <p className="text-[8px] text-white/40 uppercase mb-1">Temp (°C)</p>
                                      <p className="text-sm font-mono font-bold text-emerald-400">{record.bodyTemp}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))
                )}
              </div>"""

    content = re.sub(old_records_ui, new_records_ui, content, flags=re.DOTALL)

    with open('src/App.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == '__main__':
    update_app()
