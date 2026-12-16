
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  Users,
  Search,
  RefreshCw,
  MessageSquare,
  CalendarDays,
  Eye,
  ArrowLeft,
  UserRound,
  Bot,
  MessagesSquare,
  Ban,
  CheckCircle2,
} from "lucide-react";

function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerConversations, setCustomerConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [updatingCustomerId, setUpdatingCustomerId] = useState(null);

  const fetchCustomers = async () => {
    setLoading(true);
    setError("");

    try {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, email, created_at, account_status")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      const customerIds = (profiles || []).map(
        (customer) => customer.user_id
      );

      let conversations = [];

      if (customerIds.length > 0) {
        const { data, error: conversationsError } = await supabase
          .from("conversations")
          .select("id, user_id")
          .in("user_id", customerIds);

        if (conversationsError) throw conversationsError;

        conversations = data || [];
      }

      const conversationCounts = {};

      conversations.forEach((conversation) => {
        conversationCounts[conversation.user_id] =
          (conversationCounts[conversation.user_id] || 0) + 1;
      });

      const customerList = (profiles || []).map((customer) => ({
        ...customer,
        totalConversations:
          conversationCounts[customer.user_id] || 0,
      }));

      setCustomers(customerList);
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAccountStatus = async (customer) => {
    const currentStatus = customer.account_status || "active";
    const nextStatus = currentStatus === "active" ? "suspended" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus === "suspended" ? "suspend" : "activate"} this customer account?`
    );

    if (!confirmed) return;

    setUpdatingCustomerId(customer.user_id);
    setError("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ account_status: nextStatus })
        .eq("user_id", customer.user_id)
        .select("user_id, email, created_at, account_status")
        .single();

      if (error) throw error;

      setCustomers((currentCustomers) =>
        currentCustomers.map((item) =>
          item.user_id === customer.user_id
            ? { ...item, account_status: data.account_status }
            : item
        )
      );

      setSelectedCustomer((currentCustomer) =>
        currentCustomer?.user_id === customer.user_id
          ? { ...currentCustomer, account_status: data.account_status }
          : currentCustomer
      );
    } catch (err) {
      setError(err.message || "Unable to update customer account status.");
    } finally {
      setUpdatingCustomerId(null);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openCustomerDetails = async (customer) => {
    setSelectedCustomer(customer);
    setSelectedConversation(null);
    setMessages([]);
    setCustomerConversations([]);
    setDetailsLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, title, status, created_at, updated_at")
        .eq("user_id", customer.user_id)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      setCustomerConversations(data || []);
    } catch (err) {
      setError(err.message || "Unable to load customer conversations.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const openConversationMessages = async (conversation) => {
    setSelectedConversation(conversation);
    setMessages([]);
    setMessagesLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      setMessages(data || []);
    } catch (err) {
      setError(err.message || "Unable to load messages.");
    } finally {
      setMessagesLoading(false);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const term = search.toLowerCase();

    return (
      (customer.email || "").toLowerCase().includes(term) ||
      customer.user_id.toLowerCase().includes(term)
    );
  });

  const formatDate = (date) =>
    new Date(date).toLocaleString();

  const totalMessages = customerConversations.reduce(
    (total, conversation) => total + (conversation.messageCount || 0),
    0
  );

  // Load message counts for the selected customer's conversations.
  const loadCustomerMessageCounts = async (conversations) => {
    if (!conversations.length) return conversations;

    const conversationIds = conversations.map((item) => item.id);

    const { data, error } = await supabase
      .from("messages")
      .select("conversation_id")
      .in("conversation_id", conversationIds);

    if (error) throw error;

    const counts = {};

    (data || []).forEach((message) => {
      counts[message.conversation_id] =
        (counts[message.conversation_id] || 0) + 1;
    });

    return conversations.map((conversation) => ({
      ...conversation,
      messageCount: counts[conversation.id] || 0,
    }));
  };

  // Fetch conversations and their message counts together.
  const handleCustomerDetails = async (customer) => {
    setSelectedCustomer(customer);
    setSelectedConversation(null);
    setMessages([]);
    setCustomerConversations([]);
    setDetailsLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, title, status, created_at, updated_at")
        .eq("user_id", customer.user_id)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      const conversationsWithCounts =
        await loadCustomerMessageCounts(data || []);

      setCustomerConversations(conversationsWithCounts);
    } catch (err) {
      setError(err.message || "Unable to load customer details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="mt-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Customer Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View registered customers and their activity.
          </p>
        </div>

        <button
          onClick={fetchCustomers}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh Customers
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* CUSTOMER DETAILS */}
      {selectedCustomer ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <button
              onClick={() => {
                setSelectedCustomer(null);
                setSelectedConversation(null);
                setCustomerConversations([]);
                setMessages([]);
                setError("");
              }}
              className="mb-5 flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              <ArrowLeft size={17} />
              Back to Customers
            </button>

            <div className="flex flex-wrap items-center gap-4">
              <div className="rounded-2xl bg-indigo-100 p-4 text-indigo-600">
                <Users size={30} />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedCustomer.email || "Customer"}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Customer ID: {selectedCustomer.user_id}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Registered: {formatDate(selectedCustomer.created_at)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${(selectedCustomer.account_status || "active") === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                      }`}
                  >
                    {(selectedCustomer.account_status || "active").toUpperCase()}
                  </span>
                  <button
                    onClick={() => handleToggleAccountStatus(selectedCustomer)}
                    disabled={updatingCustomerId === selectedCustomer.user_id}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${(selectedCustomer.account_status || "active") === "active"
                        ? "bg-red-50 text-red-700 hover:bg-red-100"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                  >
                    {(selectedCustomer.account_status || "active") === "active" ? (
                      <><Ban size={14} /> Suspend Account</>
                    ) : (
                      <><CheckCircle2 size={14} /> Activate Account</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <MessageSquare className="text-indigo-600" />
                <span className="text-sm text-slate-500">
                  Total Conversations
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {customerConversations.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <MessagesSquare className="text-indigo-600" />
                <span className="text-sm text-slate-500">
                  Total Messages
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {customerConversations.reduce(
                  (total, conversation) =>
                    total + (conversation.messageCount || 0),
                  0
                )}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h3 className="font-semibold text-slate-900">
                Customer Conversations
              </h3>
            </div>

            {detailsLoading ? (
              <p className="p-10 text-center text-sm text-slate-500">
                Loading customer details...
              </p>
            ) : customerConversations.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                This customer has no conversations yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {customerConversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className="flex flex-wrap items-center gap-4 p-5"
                  >
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                      <MessageSquare size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-semibold text-slate-900">
                        {conversation.title || "New Conversation"}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        Updated: {formatDate(conversation.updated_at)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {conversation.messageCount || 0} messages
                      </p>
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${conversation.status === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                      }`}>
                      {conversation.status}
                    </span>

                    <button
                      onClick={() => openConversationMessages(conversation)}
                      className="flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                    >
                      <Eye size={16} />
                      View Chat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedConversation && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {selectedConversation.title || "Conversation"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Complete conversation history
                  </p>
                </div>

                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedConversation.status === "active"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                  }`}>
                  {selectedConversation.status}
                </span>
              </div>

              <div className="max-h-[550px] min-h-[250px] space-y-5 overflow-y-auto bg-slate-50 p-5">
                {messagesLoading ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Loading messages...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No messages found.
                  </p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex items-start gap-3 ${message.role === "user"
                          ? "justify-end"
                          : "justify-start"
                        }`}
                    >
                      {message.role === "assistant" && (
                        <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
                          <Bot size={17} />
                        </div>
                      )}

                      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${message.role === "user"
                          ? "bg-slate-900 text-white"
                          : "border border-slate-200 bg-white text-slate-700"
                        }`}>
                        <p className="whitespace-pre-wrap text-sm leading-6">
                          {message.content}
                        </p>
                        <p className={`mt-2 text-[10px] ${message.role === "user"
                            ? "text-slate-300"
                            : "text-slate-400"
                          }`}>
                          {formatDate(message.created_at)}
                        </p>
                      </div>

                      {message.role === "user" && (
                        <div className="rounded-lg bg-slate-200 p-2 text-slate-600">
                          <UserRound size={17} />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* CUSTOMER LIST */
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <Users size={22} />
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  Registered Customers
                </p>
                <p className="text-xs text-slate-500">
                  {customers.length} total customers
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search email or customer ID..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {loading ? (
            <p className="p-10 text-center text-sm text-slate-500">
              Loading customers...
            </p>
          ) : filteredCustomers.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">
              No customers found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Customer</th>
                    <th className="px-5 py-4 font-semibold">Registration Date</th>
                    <th className="px-5 py-4 font-semibold">Conversations</th>
                    <th className="px-5 py-4 font-semibold">Customer ID</th>
                    <th className="px-5 py-4 font-semibold">Account Status</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.user_id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-full bg-indigo-100 p-2 text-indigo-600">
                            <Users size={17} />
                          </div>
                          <span className="text-sm font-medium text-slate-800">
                            {customer.email || "No email"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <CalendarDays size={15} />
                          {formatDate(customer.created_at)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                          <MessageSquare size={15} />
                          {customer.totalConversations}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {customer.user_id.slice(0, 8)}...
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${(customer.account_status || "active") === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                            }`}
                        >
                          {(customer.account_status || "active").toUpperCase()}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleToggleAccountStatus(customer)}
                            disabled={updatingCustomerId === customer.user_id}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${(customer.account_status || "active") === "active"
                                ? "border border-red-200 text-red-600 hover:bg-red-50"
                                : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                          >
                            {(customer.account_status || "active") === "active" ? (
                              <><Ban size={15} /> Suspend</>
                            ) : (
                              <><CheckCircle2 size={15} /> Activate</>
                            )}
                          </button>
                          <button
                            onClick={() => handleCustomerDetails(customer)}
                            className="flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                          >
                            <Eye size={16} />
                            View Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CustomerManagement;
