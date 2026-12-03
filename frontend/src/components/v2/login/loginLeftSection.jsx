import React from 'react';

const LoginLeftSection = () => {
    return (
        <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#031A3D] p-10 md:flex lg:p-14">
            {/* Brand */}
            <div className="relative z-10 flex items-center gap-3">
                <img src="/vsph-logo-white.png" alt="VSPH" className="h-12 w-auto object-contain" />
            </div>

            {/* Message */}
            <div className="relative z-10 my-10">
                <h1 className="mb-2 text-5xl font-bold leading-[1.1] tracking-tight text-white lg:text-[3.5rem]">
                    Building What's Next.
                </h1>
                <p className="text-[16px] leading-relaxed text-white/70 max-w-md">
                    VSPH CRM
                </p>
            </div>
        </div>
    )
}

export default LoginLeftSection
