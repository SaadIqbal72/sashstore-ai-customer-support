
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import CustomerManagement from "../../components/CustomerManagement";

export default function AdminCustomers() {
    return (
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                    <Users size={15} />
                    User Management
                </div>

                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                    Customers
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                    View customers, manage accounts and review customer activity.
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <CustomerManagement />
            </motion.div>
        </div>
    );
}
