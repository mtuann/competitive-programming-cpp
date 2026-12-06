// Template: suffix tree of one static text (Ukkonen's online construction, compact form)
// Signal: one fixed text, many questions about its substrings: does p occur, where first, how many times,
//         or a sum / minimum over all distinct substrings grouped by their set of occurrences.
// Assumes: the text uses 'a'..'z' and optionally the separator '|' (to glue two texts: s1 + '|' + s2);
//          build() appends the unique terminator '{' itself. 0-based positions; patterns are non-empty
//          strings over 'a'..'z'.
// Exposes: build(text) (also runs finalize()); nodes t[v] with the edge label s[t[v].l, t[v].r) into v,
//          parent par, suffix link link and children next[code(c)]; after finalize(): depth[v] (length of the
//          string spelled from the root to the bottom of v), order (preorder, children in alphabetical
//          order, terminator first), leaves[v] (suffixes of the text below v), first[v] (smallest start
//          below v); locate(p), first_position(p), count(p), distinct_substrings(), suffix_array().
// Complexity: build O(n * SIGMA) time and memory (the fixed child array), at most 2n + 1 nodes (root
//             included) for the n + 1 characters of text + '{'; locate O(|p|).
// Main trap: a pattern can end in the middle of an edge; the answer is the node BELOW that point.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-tree/patternpositions/

#include <algorithm>
#include <array>
#include <climits>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct SuffixTree {
    static constexpr int SIGMA = 28;  // '{' (terminator), 'a'..'z', '|' (separator)
    static int code(char c) { return c == '{' ? 0 : c == '|' ? 27 : c - 'a' + 1; }

    struct Node {
        int l = 0, r = 0;    // the edge from the parent into this node spells s[l, r)
        int par = -1, link = -1;
        array<int, SIGMA> next;
        Node(int l_ = 0, int r_ = 0, int par_ = -1) : l(l_), r(r_), par(par_) { next.fill(-1); }
        int len() const { return r - l; }
    };
    struct Point {           // a place in the tree: pos characters down the edge into v
        int v, pos;          // (pos == t[v].len(): exactly at node v)
    };

    string s;                // text + '{'
    int m = 0;               // length of the text, without the terminator
    int n = 0;               // s.size() = m + 1
    vector<Node> t;
    Point ptr{0, 0};         // active point: the end of the longest suffix that is already in the tree

    // Walk the characters s[l, r) down from p. Only the first character of each edge is compared
    // ("skip / count"): callers use it for one character, or for a string known to be in the tree.
    Point go(Point p, int l, int r) const {
        while (l < r) {
            if (p.pos == t[p.v].len()) {
                int to = t[p.v].next[code(s[l])];
                if (to == -1) return {-1, -1};
                p = {to, 0};
            } else {
                if (s[t[p.v].l + p.pos] != s[l]) return {-1, -1};
                int step = min(r - l, t[p.v].len() - p.pos);
                l += step;
                p.pos += step;
            }
        }
        return p;
    }

    // Make the point p an explicit node (cut its edge in two if needed) and return that node.
    int split(Point p) {
        if (p.pos == t[p.v].len()) return p.v;
        if (p.pos == 0) return t[p.v].par;
        Node v = t[p.v];
        int mid = (int)t.size();
        t.push_back(Node(v.l, v.l + p.pos, v.par));
        t[v.par].next[code(s[v.l])] = mid;
        t[mid].next[code(s[v.l + p.pos])] = p.v;
        t[p.v].par = mid;
        t[p.v].l += p.pos;
        return mid;
    }

    // Suffix link of v: the node spelling v's string without its first character (created if needed).
    int get_link(int v) {
        if (t[v].link != -1) return t[v].link;
        if (t[v].par == -1) return 0;
        int to = get_link(t[v].par);
        return t[v].link = split(go({to, t[to].len()}, t[v].l + (t[v].par == 0), t[v].r));
    }

    // Phase i: add the character s[i] to every suffix of s[0, i).
    void extend(int i) {
        while (true) {
            Point next_ptr = go(ptr, i, i + 1);
            if (next_ptr.v != -1) {  // s[i] is already there: every shorter suffix has it too (stop)
                ptr = next_ptr;
                return;
            }
            int mid = split(ptr);
            int leaf = (int)t.size();
            t.push_back(Node(i, n, mid));  // a leaf edge runs to the end of the string ("open end")
            t[mid].next[code(s[i])] = leaf;
            ptr.v = get_link(mid);
            ptr.pos = t[ptr.v].len();
            if (mid == 0) break;
        }
    }

    vector<int> depth, order, leaves, first;

    void build(const string &text) {
        m = (int)text.size();
        s = text + '{';
        n = m + 1;
        t.assign(1, Node());
        t[0].link = 0;
        ptr = {0, 0};
        t.reserve(2 * n + 1);
        for (int i = 0; i < n; ++i) extend(i);
        finalize();
    }

    bool is_leaf(int v) const { return v != 0 && t[v].r == n; }

    void finalize() {
        int nodes = (int)t.size();
        depth.assign(nodes, 0);
        leaves.assign(nodes, 0);
        first.assign(nodes, INT_MAX);
        order.clear();
        vector<int> stack = {0};
        while (!stack.empty()) {  // iterative preorder, children in increasing code
            int v = stack.back();
            stack.pop_back();
            order.push_back(v);
            for (int c = SIGMA - 1; c >= 0; --c) {
                int to = t[v].next[c];
                if (to == -1) continue;
                depth[to] = depth[v] + t[to].len();
                stack.push_back(to);
            }
        }
        for (int k = nodes - 1; k >= 0; --k) {  // reverse preorder: children before parents
            int v = order[k];
            if (is_leaf(v) && n - depth[v] < m) {  // leaf of the suffix starting at n - depth[v]
                leaves[v] = 1;                      // (the leaf of "{" alone is not a text suffix)
                first[v] = n - depth[v];
            }
            if (v != 0) {
                int p = t[v].par;
                leaves[p] += leaves[v];
                first[p] = min(first[p], first[v]);
            }
        }
    }

    // The node whose incoming edge contains the end of p (or that p ends at exactly); -1 if p is absent.
    int locate(const string &p) const {
        int v = 0, i = 0, k = (int)p.size();
        while (i < k) {
            if (p[i] < 'a' || p[i] > 'z') return -1;
            int to = t[v].next[code(p[i])];
            if (to == -1) return -1;
            v = to;
            for (int j = t[v].l; j < t[v].r && i < k; ++j, ++i)
                if (s[j] != p[i]) return -1;
        }
        return v;
    }

    int first_position(const string &p) const {  // 0-based start of the first occurrence, or -1
        int v = locate(p);
        return v == -1 ? -1 : first[v];
    }

    int count(const string &p) const {  // number of occurrences (overlapping ones included)
        int v = locate(p);
        return v == -1 ? 0 : leaves[v];
    }

    long long distinct_substrings() const {  // non-empty distinct substrings of a text without '|'
        long long total = 0;
        for (int v = 1; v < (int)t.size(); ++v) total += max(0, min(t[v].r, m) - t[v].l);
        return total;
    }

    vector<int> suffix_array() const {  // the leaves in preorder are the suffixes in sorted order
        vector<int> sa;
        for (int v : order)
            if (is_leaf(v) && n - depth[v] < m) sa.push_back(n - depth[v]);
        return sa;
    }
};

int main() {
    SuffixTree st;
    st.build("abab");
    cout << st.t.size() << ' ' << st.first_position("ba") << ' ' << st.count("ab") << ' '
         << st.distinct_substrings() << '\n';  // 8 1 2 7
    for (int x : st.suffix_array()) cout << x << ' ';
    cout << '\n';  // 2 0 3 1
    return 0;
}
