
import re

def main():
    try:
        with open('index.html', 'r', encoding='utf-8') as f:
            index_html = f.read()
        
        with open('src/app.component.html', 'r', encoding='utf-8') as f:
            component_html = f.read()

        # Remove Angular Control Flow
        # Simple heuristic: remove lines starting with @ and matching closing braces
        component_html = re.sub(r'@for\s*\(.*?\)\s*\{', '<!-- Loop Start -->', component_html)
        component_html = re.sub(r'@if\s*\(.*?\)\s*\{', '<!-- If Start -->', component_html)
        # We need to be careful with closing braces. 
        # For this specific file, commonly used properly indented.
        # Let's just remove lines that are just "}" or "  }" or "    }"
        component_html = re.sub(r'^\s*\}\s*$', '', component_html, flags=re.MULTILINE)

        # Replace Bindings {{ ... }}
        component_html = re.sub(r'\{\{ totals\(\)\.net25 .*? \}\}', '$ 4.500.000', component_html)
        component_html = re.sub(r'\{\{ totals\(\)\.net26 .*? \}\}', '$ 5.200.000', component_html)
        component_html = re.sub(r'\{\{ totals\(\)\.diff .*? \}\}', '$ 700.000', component_html)
        component_html = re.sub(r'\{\{ totals\(\)\.percentDiff .*? \}\}', '15.5', component_html)
        component_html = re.sub(r'\{\{ currentRankLabel\(\) \}\}', 'Patrullero', component_html)
        component_html = re.sub(r'\{\{ incremento2026\(\) \}\}', '6.5', component_html)
        
        # Replace Table Loop with Mock Rows
        # Find the <tbody> content and replace it
        mock_row = '''
        <tr class="hover:bg-primary/5 transition-colors border-b border-border-dark/30">
            <td class="px-6 py-3 font-display font-medium text-white">Sueldo Básico</td>
            <td class="px-6 py-3 text-gray-400 text-right">$ 2.000.000</td>
            <td class="px-6 py-3 text-white font-bold text-right bg-primary/5 border-l border-border-dark/30">$ 2.130.000</td>
            <td class="px-6 py-3 text-right font-bold text-primary">+ $ 130.000</td>
        </tr>
        <tr class="hover:bg-primary/5 transition-colors border-b border-border-dark/30 bg-[#152e26]">
            <td class="px-6 py-3 font-display font-medium text-white">Prima Orden Público</td>
            <td class="px-6 py-3 text-gray-400 text-right">$ 500.000</td>
            <td class="px-6 py-3 text-white font-bold text-right bg-primary/5 border-l border-border-dark/30">$ 532.500</td>
            <td class="px-6 py-3 text-right font-bold text-primary">+ $ 32.500</td>
        </tr>
         <tr class="hover:bg-primary/5 transition-colors border-b border-border-dark/30">
            <td class="px-6 py-3 font-display font-medium text-red-400"><span class="flex items-center gap-2">Salud <span class="material-symbols-outlined text-[14px] opacity-50">remove_circle</span></span></td>
            <td class="px-6 py-3 text-gray-400 text-right">$ 80.000</td>
            <td class="px-6 py-3 text-white font-bold text-right bg-primary/5 border-l border-border-dark/30 text-red-400">$ 85.200</td>
            <td class="px-6 py-3 text-right font-bold text-red-500">+ $ 5.200</td>
        </tr>
        '''
        
        # Regex to target the tbody content is risky if it matches too much, but let's try to match the tbody explicitly
        component_html = re.sub(r'<tbody[^>]*>.*?</tbody>', f'<tbody class="divide-y divide-border-dark/30 font-mono text-sm">{mock_row}</tbody>', component_html, flags=re.DOTALL)
        
        # Clean remaining curlies
        component_html = re.sub(r'\{\{.*?\}\}', '...', component_html)
        
        # Clean Angular attributes i.e. [property]="value" or (event)="handler"
        # We can replace [ngModel]="..." with value="..." locally or just remove
        # Remove [something]="..."
        component_html = re.sub(r'\[.*?\]=".*?"', '', component_html)
        # Remove (something)="..."
        component_html = re.sub(r'\(.*?\)\s*=".*?"', '', component_html)


        # Inject into index.html
        final_html = index_html.replace('<app-root></app-root>', component_html)
        
        with open('_preview.html', 'w', encoding='utf-8') as f:
            f.write(final_html)

        print("Preview generated successfully.")

    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    main()
