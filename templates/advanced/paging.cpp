// Template: paging (caching) with a cache of k pages: the offline optimum (Belady, "evict the page whose next request
//           is furthest in the future") and the two classic online rules LRU and FIFO, each counting page faults.
// Signal: "a cache / library / shelf holds at most k items; each request needs its item inside; loading costs 1;
//         minimize the loads" with the whole request sequence known (offline: Belady is optimal), or a question about
//         how an online rule (LRU, FIFO) compares with that optimum (k-competitive).
// Assumes: requests in a 0-based vector req[0..n-1] of arbitrary int page ids; the cache starts EMPTY, so the first
//          request of every page is a fault; k >= 1. All three functions count faults (loads), not evictions.
// Exposes: next_uses(req) -> nxt[i] = the next j > i with req[j] == req[i], or n;
//          belady_faults(req, k), lru_faults(req, k), fifo_faults(req, k).
// Complexity: O(n log n) time and O(n) memory each (std::set / std::map; O(1) per request for LRU and FIFO with
//             hash maps).
// Main trap: Belady must compare NEXT uses (future), not last uses (that is LRU); with weighted pages (each load has
//            its own price) furthest-in-future is no longer optimal (Codeforces 802A3: min-cost flow).
// Demo input: n k, then n page ids. Demo output: the fault counts of Belady, LRU and FIFO.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/online-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/online-algorithms/heidiandlibrarymedium/

#include <iostream>
#include <iterator>
#include <list>
#include <map>
#include <queue>
#include <set>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

using namespace std;

// nxt[i] = index of the next request of the same page after i, or n when there is none.
vector<int> next_uses(const vector<int>& req) {
    int n = (int)req.size();
    vector<int> nxt(n);
    unordered_map<int, int> later;  // page -> nearest index > i where it is requested
    for (int i = n - 1; i >= 0; --i) {
        auto it = later.find(req[i]);
        nxt[i] = (it == later.end() ? n : it->second);
        later[req[i]] = i;
    }
    return nxt;
}

// Offline optimum (Belady 1966): on a fault with a full cache, evict the page requested furthest in the future.
long long belady_faults(const vector<int>& req, int k) {
    int n = (int)req.size();
    vector<int> nxt = next_uses(req);
    set<pair<int, int>> cache;       // (next use, page); the largest next use is the eviction victim
    unordered_map<int, int> key;     // page in the cache -> its next use
    long long faults = 0;
    for (int i = 0; i < n; ++i) {
        int p = req[i];
        auto it = key.find(p);
        if (it != key.end()) {
            cache.erase({it->second, p});  // a hit: only its next use changes
        } else {
            ++faults;
            if ((int)cache.size() == k) {
                auto far = prev(cache.end());  // furthest next use (n = never again)
                key.erase(far->second);
                cache.erase(far);
            }
        }
        cache.insert({nxt[i], p});
        key[p] = nxt[i];
    }
    return faults;
}

// LRU: on a fault with a full cache, evict the page whose last request is the oldest.
long long lru_faults(const vector<int>& req, int k) {
    list<int> order;                              // front = most recently used
    unordered_map<int, list<int>::iterator> pos;  // page -> its place in `order`
    long long faults = 0;
    for (int p : req) {
        auto it = pos.find(p);
        if (it != pos.end()) {
            order.erase(it->second);  // a hit: move to the front
        } else {
            ++faults;
            if ((int)order.size() == k) {
                pos.erase(order.back());  // least recently used
                order.pop_back();
            }
        }
        order.push_front(p);
        pos[p] = order.begin();
    }
    return faults;
}

// FIFO: on a fault with a full cache, evict the page that was LOADED earliest (hits do not refresh it).
long long fifo_faults(const vector<int>& req, int k) {
    queue<int> loaded;
    unordered_set<int> in;
    long long faults = 0;
    for (int p : req) {
        if (in.count(p)) continue;
        ++faults;
        if ((int)loaded.size() == k) {
            in.erase(loaded.front());
            loaded.pop();
        }
        loaded.push(p);
        in.insert(p);
    }
    return faults;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<int> req(n);
    for (int& x : req) cin >> x;
    cout << belady_faults(req, k) << ' ' << lru_faults(req, k) << ' ' << fifo_faults(req, k) << '\n';
    return 0;
}
