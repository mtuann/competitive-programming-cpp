// Template: B-Tree Ordered Set (search, insert, erase, k-th, rank, predecessor, successor)
// Signal: an ordered set where the B-tree itself is the lesson (high fanout, split on the way
// down, borrow / merge on the way down), or where a cache-friendly ordered set is wanted.
// Assumes: set semantics (distinct keys, T has <); minimum degree T_MIN >= 2, so every node
// except the root holds T_MIN - 1 .. 2 * T_MIN - 1 keys; keys inside a node are 0-based and
// sorted, child i holds the keys between key[i - 1] and key[i]; ranks are 1-based
// (kth(1) is the smallest key, count_le(x) = number of keys <= x).
// Exposes: BTreeSet<T, T_MIN>: contains, insert, erase, kth, count_le, prev_le, next_ge, size.
// Complexity: O(T_MIN * log_{T_MIN} n) time per operation (O(log n) comparisons with binary
// search inside a node), O(n) memory; height <= log_{T_MIN}((n + 1) / 2).
// Main trap: descending into a child that is full (insert) or minimal (erase) instead of
// fixing it first; forgetting to update subtree sizes after a split, borrow or merge;
// k is 1-based here (0-based in the treap, PBDS and splay sets).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/b-trees/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/b-trees/orderedset/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

template <typename T, int T_MIN = 16>
struct BTreeSet {
    static_assert(T_MIN >= 2, "minimum degree must be at least 2");
    static constexpr int MAXK = 2 * T_MIN - 1;  // most keys in a node

    struct Node {
        int n = 0;          // number of keys
        bool leaf = true;
        int sz = 0;         // keys in the whole subtree
        T key[MAXK];
        int ch[MAXK + 1];   // children (only when !leaf)
    };

    vector<Node> pool;
    vector<int> free_ids;
    int root;

    BTreeSet() { root = new_node(true); }

    int size() const { return pool[root].sz; }

    bool contains(const T& x) const {
        int u = root;
        while (true) {
            const Node& a = pool[u];
            int i = int(lower_bound(a.key, a.key + a.n, x) - a.key);
            if (i < a.n && !(x < a.key[i])) return true;
            if (a.leaf) return false;
            u = a.ch[i];
        }
    }

    bool insert(const T& x) {
        if (contains(x)) return false;
        if (pool[root].n == MAXK) {                 // full root: the tree grows here
            int s = new_node(false);
            pool[s].ch[0] = root;
            pool[s].sz = pool[root].sz;
            root = s;
            split_child(s, 0);
        }
        int u = root;
        while (true) {
            pool[u].sz++;                           // x will end up below u
            int i = int(lower_bound(pool[u].key, pool[u].key + pool[u].n, x) - pool[u].key);
            if (pool[u].leaf) {
                Node& a = pool[u];
                for (int j = a.n; j > i; j--) a.key[j] = a.key[j - 1];
                a.key[i] = x;
                a.n++;
                return true;
            }
            if (pool[pool[u].ch[i]].n == MAXK) {    // never step into a full child
                split_child(u, i);
                if (pool[u].key[i] < x) i++;
            }
            u = pool[u].ch[i];
        }
    }

    bool erase(const T& x0) {
        if (!contains(x0)) return false;
        T x = x0;                                   // the key being removed right now
        int u = root;
        while (true) {
            pool[u].sz--;                           // x leaves the subtree of u
            Node& a = pool[u];
            int i = int(lower_bound(a.key, a.key + a.n, x) - a.key);
            if (a.leaf) {                           // case 1: x is in a leaf
                for (int j = i; j + 1 < a.n; j++) a.key[j] = a.key[j + 1];
                a.n--;
                break;
            }
            if (i < a.n && !(x < a.key[i])) {       // x is in this internal node
                int y = a.ch[i], z = a.ch[i + 1];
                if (pool[y].n >= T_MIN) {           // case 2a: put the predecessor here,
                    x = max_key(y);                 // then remove it from y
                    pool[u].key[i] = x;
                    u = y;
                } else if (pool[z].n >= T_MIN) {    // case 2b: the same with the successor
                    x = min_key(z);
                    pool[u].key[i] = x;
                    u = z;
                } else {                            // case 2c: glue y + x + z, go into it
                    merge_children(u, i);
                    u = y;
                }
                continue;
            }
            if (pool[a.ch[i]].n == T_MIN - 1)       // case 3: never step into a minimal child
                i = fill_child(u, i);
            u = pool[u].ch[i];
        }
        if (pool[root].n == 0 && !pool[root].leaf) {  // empty root: the tree shrinks here
            free_ids.push_back(root);
            root = pool[root].ch[0];
        }
        return true;
    }

    // k-th smallest key, k is 1-based; false if k < 1 or k > size()
    bool kth(int k, T& out) const {
        if (k < 1 || k > size()) return false;
        int u = root;
        while (true) {
            const Node& a = pool[u];
            for (int i = 0; i <= a.n; i++) {
                if (!a.leaf) {
                    int s = pool[a.ch[i]].sz;
                    if (k <= s) { u = a.ch[i]; break; }
                    k -= s;
                }
                if (i < a.n) {
                    if (k == 1) { out = a.key[i]; return true; }
                    k--;
                }
            }
        }
    }

    // number of keys <= x
    int count_le(const T& x) const {
        int u = root, cnt = 0;
        while (true) {
            const Node& a = pool[u];
            int i = int(upper_bound(a.key, a.key + a.n, x) - a.key);  // keys a.key[0..i-1] are <= x
            cnt += i;
            if (a.leaf) return cnt;
            for (int j = 0; j < i; j++) cnt += pool[a.ch[j]].sz;
            u = a.ch[i];
        }
    }

    // largest key <= x; false if none
    bool prev_le(const T& x, T& out) const {
        bool found = false;
        int u = root;
        while (true) {
            const Node& a = pool[u];
            int i = int(upper_bound(a.key, a.key + a.n, x) - a.key);
            if (i > 0) { out = a.key[i - 1]; found = true; }
            if (a.leaf) return found;
            u = a.ch[i];
        }
    }

    // smallest key >= x; false if none
    bool next_ge(const T& x, T& out) const {
        bool found = false;
        int u = root;
        while (true) {
            const Node& a = pool[u];
            int i = int(lower_bound(a.key, a.key + a.n, x) - a.key);
            if (i < a.n) {
                out = a.key[i];
                found = true;
                if (!(x < a.key[i])) return true;   // x itself
            }
            if (a.leaf) return found;
            u = a.ch[i];
        }
    }

    int height() const {
        int h = 1;
        for (int u = root; !pool[u].leaf; u = pool[u].ch[0]) h++;
        return h;
    }

private:
    int new_node(bool leaf) {
        int id;
        if (!free_ids.empty()) {
            id = free_ids.back();
            free_ids.pop_back();
        } else {
            id = int(pool.size());
            pool.emplace_back();
        }
        pool[id].n = 0;
        pool[id].leaf = leaf;
        pool[id].sz = 0;
        return id;
    }

    void pull(int u) {
        Node& a = pool[u];
        a.sz = a.n;
        if (!a.leaf)
            for (int j = 0; j <= a.n; j++) a.sz += pool[a.ch[j]].sz;
    }

    // child i of u is full (2t-1 keys): move its median up into u, its upper half to a new node
    void split_child(int u, int i) {
        int y = pool[u].ch[i];
        int z = new_node(pool[y].leaf);
        Node& a = pool[u];
        Node& b = pool[y];
        Node& c = pool[z];
        c.n = T_MIN - 1;
        for (int j = 0; j < T_MIN - 1; j++) c.key[j] = b.key[j + T_MIN];
        if (!b.leaf)
            for (int j = 0; j < T_MIN; j++) c.ch[j] = b.ch[j + T_MIN];
        b.n = T_MIN - 1;
        for (int j = a.n; j > i; j--) a.ch[j + 1] = a.ch[j];
        a.ch[i + 1] = z;
        for (int j = a.n; j > i; j--) a.key[j] = a.key[j - 1];
        a.key[i] = b.key[T_MIN - 1];
        a.n++;
        pull(y);
        pull(z);
    }

    // children i and i+1 of u both hold t-1 keys: glue them around key i of u into child i
    void merge_children(int u, int i) {
        Node& a = pool[u];
        int y = a.ch[i], z = a.ch[i + 1];
        Node& b = pool[y];
        Node& c = pool[z];
        b.key[b.n] = a.key[i];
        for (int j = 0; j < c.n; j++) b.key[b.n + 1 + j] = c.key[j];
        if (!b.leaf)
            for (int j = 0; j <= c.n; j++) b.ch[b.n + 1 + j] = c.ch[j];
        b.n += c.n + 1;
        b.sz += c.sz + 1;
        for (int j = i; j + 1 < a.n; j++) a.key[j] = a.key[j + 1];
        for (int j = i + 1; j < a.n; j++) a.ch[j] = a.ch[j + 1];
        a.n--;
        free_ids.push_back(z);
    }

    // child i of u has t-1 keys: give it a key from a sibling (borrow) or merge with one;
    // returns the index of the child that now holds the searched range
    int fill_child(int u, int i) {
        Node& a = pool[u];
        if (i > 0 && pool[a.ch[i - 1]].n >= T_MIN) {         // borrow from the left sibling
            Node& c = pool[a.ch[i]];
            Node& l = pool[a.ch[i - 1]];
            for (int j = c.n; j > 0; j--) c.key[j] = c.key[j - 1];
            if (!c.leaf)
                for (int j = c.n + 1; j > 0; j--) c.ch[j] = c.ch[j - 1];
            c.key[0] = a.key[i - 1];
            if (!c.leaf) c.ch[0] = l.ch[l.n];
            a.key[i - 1] = l.key[l.n - 1];
            c.n++;
            l.n--;
            pull(a.ch[i - 1]);
            pull(a.ch[i]);
            return i;
        }
        if (i < a.n && pool[a.ch[i + 1]].n >= T_MIN) {       // borrow from the right sibling
            Node& c = pool[a.ch[i]];
            Node& r = pool[a.ch[i + 1]];
            c.key[c.n] = a.key[i];
            if (!c.leaf) c.ch[c.n + 1] = r.ch[0];
            a.key[i] = r.key[0];
            for (int j = 0; j + 1 < r.n; j++) r.key[j] = r.key[j + 1];
            if (!r.leaf)
                for (int j = 0; j < r.n; j++) r.ch[j] = r.ch[j + 1];
            c.n++;
            r.n--;
            pull(a.ch[i]);
            pull(a.ch[i + 1]);
            return i;
        }
        if (i < a.n) {                                       // merge with the right sibling
            merge_children(u, i);
            return i;
        }
        merge_children(u, i - 1);                            // last child: merge with the left one
        return i - 1;
    }

    T max_key(int u) const {
        while (!pool[u].leaf) u = pool[u].ch[pool[u].n];
        return pool[u].key[pool[u].n - 1];
    }

    T min_key(int u) const {
        while (!pool[u].leaf) u = pool[u].ch[0];
        return pool[u].key[0];
    }
};

int main() {
    BTreeSet<int, 2> s;
    for (int x : {10, 20, 30, 40, 50, 60, 70}) s.insert(x);
    s.erase(40);
    int v = 0;
    cout << s.size() << ' ' << s.contains(40) << ' ' << s.count_le(45);
    if (s.kth(4, v)) cout << ' ' << v;
    if (s.next_ge(41, v)) cout << ' ' << v;
    cout << '\n';
    return 0;
}
