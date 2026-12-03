import React from 'react';

const LoginLeftSection = () => {
    return (
        <div className="relative w-1/2 flex-col overflow-hidden bg-[#F4F7FC] p-10 md:flex lg:p-14">
            {/* Abstract line art background */}
            <div
                className="pointer-events-none absolute inset-0 opacity-100"
                style={{
                    backgroundImage: `
                        radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 40%),
                        radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.15) 0%, transparent 40%),
                        radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)
                    `,
                }}
            />
            <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                    backgroundImage: `
                        repeating-linear-gradient(
                            45deg,
                            transparent,
                            transparent 2px,
                            rgba(226, 232, 240, 0.5) 2px,
                            rgba(226, 232, 240, 0.5) 4px
                        )
                    `,
                }}
            />
        </div>
    )
}

export default LoginLeftSection
