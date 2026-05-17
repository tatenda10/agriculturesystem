<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>App Layout</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: "Nunito", sans-serif;
        }
    </style>
</head>
<body class="min-h-screen overflow-hidden bg-gray-200 text-sm">
    <div class="flex min-h-screen flex-col overflow-hidden bg-gray-200 xl:pl-64">
        <nav class="sticky top-0 z-20 border-b border-gray-200 bg-white shadow-lg">
            <div class="flex h-16 flex-wrap items-center justify-between px-4 sm:px-3 lg:px-4">
                <div class="flex flex-1 items-center justify-between gap-4">
                    <div class="flex items-center xl:hidden">
                        <button id="toggle-menu"
                                type="button"
                                class="inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white">
                            <span class="sr-only">Open main menu</span>
                            <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                                 stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                      d="M4 6h16M4 12h16M4 18h16"></path>
                            </svg>
                        </button>
                    </div>

                    <h2 class="text-xl font-extrabold text-gray-900 sm:text-2xl lg:text-3xl">
                        IFRS 17 Reporting Suite
                    </h2>

                    <div class="hidden items-center xl:flex">
                        <div class="flex space-x-6 capitalize">
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-bold text-indigo-500">Dashboard</a>
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">Data Management</a>
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">Assumptions</a>
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">Valuations</a>
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">Reports</a>
                            <a href="#" class="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">Configurations</a>
                        </div>
                    </div>

                    <div class="flex items-center space-x-4">
                        <div class="relative xl:hidden">
                            <button id="mobile-nav-button"
                                    type="button"
                                    class="flex items-center justify-between rounded-sm px-3 py-2 text-gray-900 hover:bg-gray-100">
                                Menu
                                <svg class="ms-2.5 h-2.5 w-2.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"
                                     fill="none" viewBox="0 0 10 6">
                                    <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                                          stroke-width="2" d="m1 1 4 4 4-4"></path>
                                </svg>
                            </button>
                            <div id="mobile-nav-menu"
                                 class="absolute right-0 z-50 mt-2 hidden w-44 rounded-sm bg-white py-2 text-sm text-gray-700 shadow-lg">
                                <a href="#" class="block px-4 py-2 font-bold text-indigo-500">Dashboard</a>
                                <a href="#" class="block px-4 py-2 hover:bg-gray-100">Data Management</a>
                                <a href="#" class="block px-4 py-2 hover:bg-gray-100">Assumptions</a>
                                <a href="#" class="block px-4 py-2 hover:bg-gray-100">Valuations</a>
                                <a href="#" class="block px-4 py-2 hover:bg-gray-100">Reports</a>
                                <a href="#" class="block px-4 py-2 hover:bg-gray-100">Configurations</a>
                            </div>
                        </div>

                        <div class="relative">
                            <button id="user-menu-button"
                                    type="button"
                                    class="flex rounded-full bg-gray-800 text-sm focus:ring-4 focus:ring-gray-300">
                                <span class="sr-only">Open user menu</span>
                                <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600">
                                    <span class="text-sm font-medium leading-none text-white">U</span>
                                </span>
                            </button>
                            <div id="user-dropdown"
                                 class="absolute right-0 z-50 my-4 hidden w-56 list-none divide-y divide-gray-100 bg-white text-base shadow-lg">
                                <div class="px-4 py-3">
                                    <span class="block text-sm text-gray-900">User Name</span>
                                    <span class="block truncate text-sm text-gray-500">user@example.com</span>
                                </div>
                                <ul class="py-2">
                                    <li><a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Your Profile</a></li>
                                    <li><a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Settings</a></li>
                                    <li><a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sign out</a></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </nav>

        <main class="flex flex-1 overflow-hidden p-2">
            <div class="flex flex-1 flex-col overflow-y-auto p-2">
                <div class="rounded-sm bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 text-white">
                    <div class="px-6 py-8">
                        <h1 class="text-3xl font-bold tracking-tight">Main Dashboard</h1>
                        <p class="mt-2 text-indigo-100">Replace this area with your page content.</p>
                    </div>
                </div>

                <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
                    <section class="border border-slate-200 bg-white p-6 shadow-sm">
                        <p class="text-sm font-medium text-slate-600">Metric One</p>
                        <p class="mt-2 text-2xl font-bold text-slate-900">128</p>
                    </section>
                    <section class="border border-slate-200 bg-white p-6 shadow-sm">
                        <p class="text-sm font-medium text-slate-600">Metric Two</p>
                        <p class="mt-2 text-2xl font-bold text-slate-900">64</p>
                    </section>
                    <section class="border border-slate-200 bg-white p-6 shadow-sm">
                        <p class="text-sm font-medium text-slate-600">Metric Three</p>
                        <p class="mt-2 text-2xl font-bold text-slate-900">32</p>
                    </section>
                    <section class="border border-slate-200 bg-white p-6 shadow-sm">
                        <p class="text-sm font-medium text-slate-600">Metric Four</p>
                        <p class="mt-2 text-2xl font-bold text-slate-900">16</p>
                    </section>
                </div>
            </div>
        </main>

        <aside id="app-sidebar"
               class="fixed left-0 top-0 z-40 flex h-screen w-64 -translate-x-full flex-col border-r border-gray-200 bg-gray-700 p-2 transition-transform duration-300 xl:translate-x-0">
            <div class="flex h-0 flex-1 flex-col overflow-y-auto pb-4 pt-5">
                <div class="mb-6 flex flex-shrink-0 items-center px-4">
                    <span class="text-base font-bold tracking-wider text-white">IFRS 17 Insight</span>
                </div>

                <div class="px-4 text-sm font-medium uppercase tracking-wider text-gray-500">
                    Dashboard
                </div>
                <nav class="mt-5 space-y-1 px-2">
                    <a href="#" class="group flex items-center rounded-sm bg-indigo-600 px-2 py-2 text-sm font-medium text-white hover:bg-gray-50/20">
                        <svg class="mr-3 h-6 w-6 text-gray-200 group-hover:text-gray-50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                        </svg>
                        Overview
                    </a>
                    <a href="#" class="group flex items-center rounded-sm px-2 py-2 text-sm font-medium text-white hover:bg-gray-50/20">
                        <svg class="mr-3 h-6 w-6 text-gray-200 group-hover:text-gray-50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Recent Activity
                    </a>
                </nav>

                <div class="mt-8 px-4 text-sm font-medium uppercase tracking-wider text-gray-500">
                    Data Management
                </div>
                <nav class="mt-5 space-y-1 px-2">
                    <a href="#" class="group flex items-center rounded-sm px-2 py-2 text-sm font-medium text-white hover:bg-gray-50/20">
                        <svg class="mr-3 h-6 w-6 text-gray-200 group-hover:text-gray-50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                        </svg>
                        Product Lines
                    </a>
                    <a href="#" class="group flex items-center rounded-sm px-2 py-2 text-sm font-medium text-white hover:bg-gray-50/20">
                        <svg class="mr-3 h-6 w-6 text-gray-200 group-hover:text-gray-50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        Insurance Contracts
                    </a>
                    <a href="#" class="group flex items-center rounded-sm px-2 py-2 text-sm font-medium text-white hover:bg-gray-50/20">
                        <svg class="mr-3 h-6 w-6 text-gray-200 group-hover:text-gray-50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Premium Payments
                    </a>
                </nav>
            </div>
        </aside>

        <div id="sidebar-backdrop" class="fixed inset-0 z-30 hidden bg-gray-900/50 xl:hidden"></div>

        <footer class="border-t border-gray-200 bg-white">
            <div class="mx-auto max-w-7xl px-4 py-3">
                <p class="text-center text-sm text-gray-500">
                    &copy; 2026 IFRS 17 Insight. All rights reserved.
                </p>
            </div>
        </footer>
    </div>

    <script>
        const sidebar = document.getElementById("app-sidebar");
        const backdrop = document.getElementById("sidebar-backdrop");
        const toggleMenu = document.getElementById("toggle-menu");
        const mobileNavButton = document.getElementById("mobile-nav-button");
        const mobileNavMenu = document.getElementById("mobile-nav-menu");
        const userMenuButton = document.getElementById("user-menu-button");
        const userDropdown = document.getElementById("user-dropdown");

        function openSidebar() {
            sidebar.classList.remove("-translate-x-full");
            backdrop.classList.remove("hidden");
        }

        function closeSidebar() {
            sidebar.classList.add("-translate-x-full");
            backdrop.classList.add("hidden");
        }

        toggleMenu?.addEventListener("click", openSidebar);
        backdrop?.addEventListener("click", closeSidebar);

        mobileNavButton?.addEventListener("click", function () {
            mobileNavMenu.classList.toggle("hidden");
        });

        userMenuButton?.addEventListener("click", function () {
            userDropdown.classList.toggle("hidden");
        });

        document.addEventListener("click", function (event) {
            if (!mobileNavButton?.contains(event.target) && !mobileNavMenu?.contains(event.target)) {
                mobileNavMenu?.classList.add("hidden");
            }

            if (!userMenuButton?.contains(event.target) && !userDropdown?.contains(event.target)) {
                userDropdown?.classList.add("hidden");
            }
        });
    </script>
</body>
</html>