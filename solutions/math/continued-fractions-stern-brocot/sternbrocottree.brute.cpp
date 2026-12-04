// Brute force for Stern-Brocot Tree: one L or R per step (small values only). The path to a/b compares a/b
// with the current node and moves; decode applies the moves one by one; LCA is the longest common prefix of
// the two step strings; ANCESTOR takes the first k steps; RANGE is the pair of bounds at the end of the walk.
#include <cstdio>
#include <string>
#include <utility>
using namespace std;
typedef long long ll;

string path_to(ll a, ll b) {
    ll lp = 0, lq = 1, hp = 1, hq = 0, mp = 1, mq = 1;
    string s;
    while (mp != a || mq != b) {
        if (a * mq < mp * b) s += 'L', hp = mp, hq = mq;
        else s += 'R', lp = mp, lq = mq;
        mp = lp + hp, mq = lq + hq;
    }
    return s;
}
// node and bounds after a step string
void follow(const string& s, ll& lp, ll& lq, ll& hp, ll& hq) {
    lp = 0, lq = 1, hp = 1, hq = 0;
    for (char c : s) {
        if (c == 'R') lp += hp, lq += hq;
        else hp += lp, hq += lq;
    }
}
void print_node(const string& s) {
    ll lp, lq, hp, hq;
    follow(s, lp, lq, hp, hq);
    printf("%lld %lld\n", lp + hp, lq + hq);
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char cmd[32];
    while (t--) {
        scanf("%31s", cmd);
        string q = cmd;
        if (q == "ENCODE_PATH") {
            ll a, b;
            scanf("%lld %lld", &a, &b);
            string s = path_to(a, b);
            string out;
            int runs = 0;
            for (size_t i = 0; i < s.size();) {
                size_t j = i;
                while (j < s.size() && s[j] == s[i]) ++j;
                out += " " + string(1, s[i]) + " " + to_string(j - i);
                ++runs;
                i = j;
            }
            printf("%d%s\n", runs, out.c_str());
        } else if (q == "DECODE_PATH") {
            int k;
            scanf("%d", &k);
            string s;
            for (int i = 0; i < k; ++i) {
                char c;
                ll n;
                scanf(" %c %lld", &c, &n);
                s += string(n, c);
            }
            print_node(s);
        } else if (q == "LCA") {
            ll a, b, c, d;
            scanf("%lld %lld %lld %lld", &a, &b, &c, &d);
            string s = path_to(a, b), r = path_to(c, d);
            size_t k = 0;
            while (k < s.size() && k < r.size() && s[k] == r[k]) ++k;
            print_node(s.substr(0, k));
        } else if (q == "ANCESTOR") {
            ll k, a, b;
            scanf("%lld %lld %lld", &k, &a, &b);
            string s = path_to(a, b);
            if ((ll)s.size() < k) printf("-1\n");
            else print_node(s.substr(0, k));
        } else {
            ll a, b, lp, lq, hp, hq;
            scanf("%lld %lld", &a, &b);
            follow(path_to(a, b), lp, lq, hp, hq);
            printf("%lld %lld %lld %lld\n", lp, lq, hp, hq);
        }
    }
    return 0;
}
