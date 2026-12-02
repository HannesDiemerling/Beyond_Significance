-- Formel und Satzzeichen zusammenhalten (in allen drei Workshops gleich).
--
-- Chrome darf die Zeile zwischen einer Formel im Satz ($…$, als MathML gesetzt)
-- und dem direkt folgenden Satzzeichen umbrechen. Dann steht der Punkt allein am
-- Anfang der nächsten Zeile. Dieser Filter fasst die Formel mit den angrenzenden
-- Satzzeichen (davor „ ( [, danach . , ; : ! ? ) ] “ %) in einen Span, der nicht
-- umbricht. Am Text ändert sich nichts.

local DANACH = { ["."] = true, [","] = true, [";"] = true, [":"] = true, ["!"] = true,
                 ["?"] = true, [")"] = true, ["]"] = true, ["“"] = true, ["%"] = true }
local DAVOR = { ["("] = true, ["["] = true, ["„"] = true }

local function zeichen(s, i)
  return pandoc.text.sub(s, i, i)
end

function Inlines(els)
  local out = pandoc.List()
  local i = 1
  while i <= #els do
    local el = els[i]
    if el.t == "Math" and el.mathtype == "InlineMath" then
      local teile = pandoc.List({ el })
      -- Satzzeichen direkt davor (ohne Leerzeichen dazwischen)
      local vor = out[#out]
      if vor and vor.t == "Str" then
        local n = pandoc.text.len(vor.text)
        if DAVOR[zeichen(vor.text, n)] then
          teile:insert(1, pandoc.Str(zeichen(vor.text, n)))
          if n > 1 then
            out[#out] = pandoc.Str(pandoc.text.sub(vor.text, 1, n - 1))
          else
            out:remove(#out)
          end
        end
      end
      -- Satzzeichen direkt danach
      local rest = nil
      local nach = els[i + 1]
      if nach and nach.t == "Str" and DANACH[zeichen(nach.text, 1)] then
        local n = pandoc.text.len(nach.text)
        local k = 1
        while k <= n and DANACH[zeichen(nach.text, k)] do k = k + 1 end
        teile:insert(pandoc.Str(pandoc.text.sub(nach.text, 1, k - 1)))
        if k <= n then rest = pandoc.Str(pandoc.text.sub(nach.text, k, n)) end
        i = i + 1
      end
      if #teile > 1 then
        out:insert(pandoc.Span(teile, { class = "text-nowrap" }))
      else
        out:insert(el)
      end
      if rest then out:insert(rest) end
    else
      out:insert(el)
    end
    i = i + 1
  end
  return out
end
