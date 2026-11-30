/*
 * Flowing path geometry adapted from Hirael Login 03:
 * https://hirael.com/blocks/auth/login-03
 * https://github.com/MohammadShehadeh/hirael
 *
 * MIT License — Copyright (c) Mohammad Shehadeh
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

// Sample both families of the reference curves at reduced density.
// The paths are immutable; only the decorative highlight layer animates.
const paths = [1, -1].flatMap(position =>
    Array.from({ length: 18 }, (_, index) => {
        const i = index * 2;
        return {
            id: `${position}-${i}`,
            d: `M-${380 - i * 5 * position} -${189 + i * 6} C-${380 - i * 5 * position} -${189 + i * 6} -${312 - i * 5 * position} ${216 - i * 6} ${152 - i * 5 * position} ${343 - i * 6} C${616 - i * 5 * position} ${470 - i * 6} ${684 - i * 5 * position} ${875 - i * 6} ${684 - i * 5 * position} ${875 - i * 6}`,
            width: .65 + i * .025,
            opacity: .08 + i * .006,
        };
    })
);

const LoginBrandPanel = () => (
    <aside className="crm-login-brand" aria-hidden="true">
        <svg className="crm-login-art" viewBox="0 0 696 560"
            preserveAspectRatio="xMidYMid slice" fill="none" focusable="false">
            <defs>
                <linearGradient id="crm-login-path-fade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="white" stopOpacity=".35" />
                    <stop offset=".3" stopColor="white" />
                    <stop offset=".8" stopColor="white" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                </linearGradient>
                <mask id="crm-login-path-mask">
                    <rect width="696" height="560" fill="url(#crm-login-path-fade)" />
                </mask>
            </defs>
            <g mask="url(#crm-login-path-mask)" stroke="currentColor">
                {paths.map(path => (
                    <path key={path.id} d={path.d}
                        strokeWidth={path.width} strokeOpacity={path.opacity} />
                ))}
                <g className="crm-login-art-highlight" stroke="var(--color-vsph-core-blue)" strokeWidth="1.5">
                    {paths.filter((_, index) => index % 9 === 4).map(path => (
                        <path key={path.id} d={path.d} strokeOpacity=".5" />
                    ))}
                </g>
            </g>
        </svg>
        <div className="crm-login-brand-copy">
            <p>Building What's Next.</p>
            <span>VSPH CRM</span>
        </div>
    </aside>
)

export default LoginBrandPanel
