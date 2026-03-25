import re
import sys

def remove_bp_and_ip():
    with open('src/App.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Interfaces
    content = re.sub(r'\s*systolicBP:\s*number;\s*diastolicBP:\s*number;', '', content)
    content = re.sub(r'\s*sysNormalMin:\s*number;.*?diaCriticalMin:\s*number;', '', content, flags=re.DOTALL)
    
    # 2. DEFAULT_THRESHOLDS
    content = re.sub(r'\s*sysNormalMin:\s*90,.*?diaCriticalMin:\s*55,', '', content, flags=re.DOTALL)

    # 3. INITIAL_RECORDS
    content = re.sub(r',\s*systolicBP:\s*\d+,\s*diastolicBP:\s*\d+', '', content)
    
    # 4. healthData state
    content = re.sub(r',\s*systolicBP:\s*\d+,\s*diastolicBP:\s*\d+', '', content)

    # 5. CSV headers
    content = content.replace(", 'BP Systolic', 'BP Diastolic'", "")
    content = re.sub(r'\s+r\.systolicBP,\s+r\.diastolicBP,', '', content)

    # 6. Fetch / Interval logic
    content = re.sub(r',\s*systolicBP:\s*Math\.max.*?Math\.random\(\).*?diastolicBP:\s*Math\.max.*?Math\.random\(\).*?\* 2\)\)', '', content, flags=re.DOTALL)

    # 7. Stroke logic
    content = re.sub(r'const isCriticalBP = .*?;\n\s*', '', content)
    content = re.sub(r'const isBPNormal.*?;', '', content, flags=re.DOTALL)
    content = re.sub(r'const isSysNormal.*?;', '', content)
    content = re.sub(r'const isDiaNormal.*?;', '', content)
    
    content = content.replace("if (isCriticalBP) criticalReasons.push(`Critical BP (${Math.round(healthData.systolicBP)}/${Math.round(healthData.diastolicBP)})`);\n    ", "")
    content = re.sub(r'if \(healthData\.systolicBP.*?warningReasons\.push[^;]+;\n\s*', '', content)
    content = re.sub(r'if \(healthData\.diastolicBP.*?warningReasons\.push[^;]+;\n\s*', '', content)

    content = content.replace("isCriticalBP && isCriticalSpO2", "isCriticalSpO2 && isCriticalHR")
    content = content.replace("isCriticalBP || isCriticalSpO2 || isCriticalHR", "isCriticalSpO2 || isCriticalHR")

    # 8. Sidebar Hardware IP Input
    content = re.sub(r'<div className="flex flex-col gap-2 relative">\s*<label className="text-\[10px].*?Hardware IP</label>\s*<input[^>]+/>\s*</div>', '', content, flags=re.DOTALL)
    
    # 9. Gauge grid class
    content = content.replace('grid cols-1 md:grid-cols-3', 'grid cols-1 md:grid-cols-2')
    content = content.replace('className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8"', 'className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 max-w-2xl mx-auto"')
    
    # 10. BP Gauge block
    bp_block = r'<div className="flex flex-col items-center justify-center gap-2 bg-\[#1a1d23\] rounded-3xl border border-white/5 p-6">\s*<div className="text-\[10px\] font-mono uppercase tracking-widest text-white/50 mb-1">\s*Blood Pressure\s*</div>.*?</div>\s*</div>\s*</div>'
    content = re.sub(bp_block, '</div>', content, flags=re.DOTALL)

    # 11. Modal Handle Save Record
    content = re.sub(r',\s*systolicBP:\s*Number.*?diastolicBP:\s*Number.*?\(formData\.get\(\'diastolicBP\'\)\)', '', content, flags=re.DOTALL)

    with open('src/App.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == "__main__":
    remove_bp_and_ip()
